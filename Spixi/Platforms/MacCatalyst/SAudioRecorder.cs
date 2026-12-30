using AudioToolbox;
using AVFoundation;
using Foundation;
using IXICore.Meta;
using SPIXI.VoIP;
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;

namespace Spixi
{
    public class SAudioRecorder : IAudioRecorder, IAudioEncoderCallback
    {
        private Action<byte[]> OnSoundDataReceived;

        private AVAudioConverter audioConverter = null;
        private AVAudioEngine audioRecorder = null;
        // The object of the InputNode is released in stop() BEFORE the engine (see SAudioPlayer).
        private AVAudioInputNode inputNode = null;
        private IAudioEncoder audioEncoder = null;

        bool running = false;
        volatile bool muted = false;   // the microphone data is set to zero, the frames go on

        /* This instance records a VOICE MESSAGE (startVoiceMessage): PlayAndRecord with DefaultToSpeaker (the output is not left on the ear speaker,
         * and the sound of other apps is interrupted, not mixed), Opus at voiceBitrate with the VOIP application, and an observer for interruptions.
         * false = a call (start). */
        bool voiceMode = false;
        volatile bool voiceFlushing = false;   // true only inside stop() of a voice message
        int voiceBitrate = 0;
        volatile Action<int>? voiceLevel = null;   // the live level of the microphone, for a voice message only
        Action? voiceInterrupted = null;
        NSObject? voiceInterruptionObserver = null;

        public void setMuted(bool is_muted)
        {
            muted = is_muted;
        }

        /* The live wave of the recording bar. Read on the capture thread, for a voice message only (tapVoiceLevel). */
        public void setOnVoiceLevel(Action<int>? on_level)
        {
            voiceLevel = on_level;
        }

        List<byte[]> outputBuffers = new List<byte[]>();

        Thread recordThread = null;

        AVAudioFormat desiredFormat;
        AVAudioFormat recordingFormat;

        int sampleRate = SPIXI.Meta.Config.VoIP_sampleRate;
        int bitsPerSample = SPIXI.Meta.Config.VoIP_bitsPerSample;
        int channels = SPIXI.Meta.Config.VoIP_channels;

        private static SAudioRecorder _singletonInstance;
        public static SAudioRecorder Instance()
        {
            if (_singletonInstance == null)
            {
                _singletonInstance = new SAudioRecorder();
            }
            return _singletonInstance;
        }

        public void start(string codec)
        {
            if (running)
            {
                Logging.warn("Audio recorder is already running.");
                return;
            }
            running = true;
            voiceMode = false;   // a call

            lock (outputBuffers)
            {
                outputBuffers.Clear();
            }

            initEncoder(codec);
            initRecorder();

            recordThread = new Thread(recordLoop);
            recordThread.Start();
        }

        /* Records a VOICE MESSAGE (see the fields). When it throws, `running` stays set, as in start(codec): the caller (VoiceClips) disposes the
         * instance at any failure. */
        public void startVoiceMessage(int bitrate, Action? onInterrupted)
        {
            if (running)
            {
                Logging.warn("Audio recorder is already running.");
                return;
            }
            running = true;
            voiceMode = true;
            voiceBitrate = bitrate;
            voiceInterrupted = onInterrupted;

            lock (outputBuffers)
            {
                outputBuffers.Clear();
            }

            initEncoder("opus");
            initRecorder();
            try
            {
                voiceInterruptionObserver = AVAudioSession.Notifications.ObserveInterruption((sender, args) =>
                {
                    if (args.InterruptionType == AVAudioSessionInterruptionType.Began)
                    {
                        try { voiceInterrupted?.Invoke(); } catch (Exception) { }
                    }
                });
            }
            catch (Exception e)
            {
                Logging.warn("Voice: interruption observer failed (" + e.GetType().Name + ")");
            }

            recordThread = new Thread(recordLoop);
            recordThread.Start();
        }

        private void initRecorder()
        {
            NSError error = new NSError();
            if (!AVAudioSession.SharedInstance().SetPreferredSampleRate(sampleRate, out error))
            {
                throw new Exception("Error setting preferred sample rate for recorder: " + error);
            }
            if (voiceMode)
            {
                // A voice message: no mixing (the sound of other apps pauses), and DefaultToSpeaker, so that the output is not left on the ear
                // speaker.
                AVAudioSession.SharedInstance().SetCategory(AVAudioSessionCategory.PlayAndRecord, AVAudioSessionCategoryOptions.DefaultToSpeaker);
            }
            else
            {
                AVAudioSession.SharedInstance().SetCategory(AVAudioSessionCategory.PlayAndRecord, AVAudioSessionCategoryOptions.InterruptSpokenAudioAndMixWithOthers);
            }
            AVAudioSession.SharedInstance().SetActive(true);

            audioRecorder = new AVAudioEngine();

            // AVAudioEngine refuses a tap whose format is not the one of the microphone (the input node). So the tap has the format of the
            // microphone, and an AVAudioConverter makes the 16 kHz Int16 of the codec, as in Platforms/iOS/SAudioRecorder.cs.
            desiredFormat = new AVAudioFormat(AVAudioCommonFormat.PCMInt16, sampleRate, (uint)channels, false);
            inputNode = audioRecorder.InputNode;
            recordingFormat = inputNode.GetBusOutputFormat(0);

            Logging.info($"Recording format: {recordingFormat}");
            Logging.info($"Desired output format: {desiredFormat}");

            // No microphone (or no permission yet) reports a 0 Hz / 0 ch format; a converter from
            // it is invalid. Throw a clear reason instead of an ObjC exception inside the tap.
            if (recordingFormat == null || recordingFormat.SampleRate <= 0 || recordingFormat.ChannelCount == 0)
            {
                inputNode?.Dispose();   // after a failed start too: the node must not be left to the garbage collector
                inputNode = null;
                throw new Exception("No usable microphone input format: " + recordingFormat);
            }

            audioConverter = new AVAudioConverter(recordingFormat, desiredFormat);

            uint bufferSize = (uint)(recordingFormat.SampleRate * 0.1); // 100 ms (a request; macOS may deliver other sizes)
            inputNode.InstallTapOnBus(0, bufferSize, recordingFormat, onDataAvailable);

            audioRecorder.Prepare();
            if (!audioRecorder.StartAndReturnError(out error))
            {
                throw new Exception("Error starting recording audio engine: " + error);
            }
        }

        private void onDataAvailable(AVAudioPcmBuffer buffer, AVAudioTime when)
        {
            var conv = audioConverter;   // read one time: stop() can dispose it and set the field to null on another thread
            if (!running || conv == null || buffer == null || buffer.FrameLength == 0)
            {
                return;
            }

            // macOS does not honour the tap's bufferSize request, so the output is sized from the
            // frames that ACTUALLY arrived (+ 1 for the resampler's rounding) — never a fixed 100 ms.
            double ratio = desiredFormat.SampleRate / recordingFormat.SampleRate;
            uint capacity = (uint)Math.Ceiling(buffer.FrameLength * ratio) + 1;
            AVAudioPcmBuffer outputBuffer = new AVAudioPcmBuffer(desiredFormat, capacity);

            // ONE-SHOT input: the converter may pull more than once to fill the output. Handing it
            // the same tap buffer again would DUPLICATE audio, so the second pull says "no data
            // now" and the converter keeps the rest for the next tap.
            bool supplied = false;
            AVAudioConverterInputHandler inputHandler = (uint inNumberOfPackets, out AVAudioConverterInputStatus outStatus) =>
            {
                if (supplied)
                {
                    outStatus = AVAudioConverterInputStatus.NoDataNow;
                    return null;
                }
                supplied = true;
                outStatus = AVAudioConverterInputStatus.HaveData;
                return buffer;
            };
            NSError? outError = null;
            AVAudioConverterOutputStatus status;
            try
            {
                status = conv.ConvertToBuffer(outputBuffer, out outError, inputHandler);
            }
            catch (Exception e)
            {
                Logging.warn("Conversion aborted: " + e.GetType().Name);   // a tap in flight during stop()
                return;
            }
            if (status == AVAudioConverterOutputStatus.Error || status == AVAudioConverterOutputStatus.EndOfStream)
            {
                Logging.warn("Conversion failed. Status: {0}, Error: {1}", status, outError?.LocalizedDescription ?? "Unknown error");
                return;
            }
            if (outputBuffer.FrameLength == 0)
            {
                return; // InputRanDry with nothing produced yet — the resampler is priming
            }

            AudioBuffer audioBuffer = outputBuffer.AudioBufferList[0];
            byte[] data = new byte[audioBuffer.DataByteSize];
            Marshal.Copy(audioBuffer.Data, data, 0, audioBuffer.DataByteSize);

            encode(data, 0, data.Length);
        }

        private void initEncoder(string codec)
        {
            switch (codec)
            {
                case "opus":
                    initOpusEncoder();
                    break;

                default:
                    throw new Exception("Unknown recorder codec selected " + codec);
            }
        }

        private void initOpusEncoder()
        {
            // A voice message has VoiceCodec.BitrateBps, a call 24 000; both use the VOIP application.
            audioEncoder = new OpusEncoder(sampleRate, voiceMode ? voiceBitrate : 24000, channels, Concentus.Enums.OpusApplication.OPUS_APPLICATION_VOIP, this);
            audioEncoder.start();
        }

        public void stop()
        {
            if (!running)
            {
                return;
            }
            voiceFlushing = voiceMode;   // the frames that the encoder still has in work go into the voice message
            running = false;
            voiceLevel = null;   // the callback ends with the recording

            if (voiceMode)
            {
                // The observer goes first: the end of the session must not call back into a voice message that is over. The session is released at
                // the END, after the engine has stopped (a session with running sound cannot be ended), with NotifyOthersOnDeactivation, so that
                // paused music goes on.
                voiceInterruptionObserver?.Dispose();
                voiceInterruptionObserver = null;
                voiceInterrupted = null;
            }
            else
            {
                AVAudioSession.SharedInstance().SetActive(false);
            }

            if (audioRecorder != null)
            {
                try
                {
                    inputNode?.RemoveTapOnBus(0);
                    audioRecorder.Stop();
                    audioRecorder.Reset();
                }
                catch (Exception)
                {

                }
                inputNode?.Dispose();   // before the engine
                inputNode = null;
                audioRecorder.Dispose();
                audioRecorder = null;
            }

            if (audioConverter != null)
            {
                audioConverter.Dispose();
                audioConverter = null;
            }

            if (audioEncoder != null)
            {
                audioEncoder.stop();
                audioEncoder.Dispose();
                audioEncoder = null;
            }

            if (voiceMode)
            {
                flushVoiceTail();   // the last packets go into the voice message; a call drops them
            }
            voiceFlushing = false;
            lock (outputBuffers)
            {
                outputBuffers.Clear();
            }
            if (voiceMode)
            {
                try
                {
                    AVAudioSession.SharedInstance().SetActive(false, AVAudioSessionSetActiveOptions.NotifyOthersOnDeactivation, out NSError? deactivateError);
                }
                catch (Exception)
                {
                }
            }
        }

        /** At stop() of a voice message the packets that still wait in outputBuffers (less than one batch of 150 bytes) go to the callback ONE time.
         *  VoiceClips knows by its generation that they belong to the recording that ends. Not for a call. */
        private void flushVoiceTail()
        {
            byte[]? tail = null;
            lock (outputBuffers)
            {
                int total = 0;
                foreach (var buf in outputBuffers)
                {
                    total += buf.Length;
                }
                if (total > 0)
                {
                    tail = new byte[total];
                    int written = 0;
                    foreach (var buf in outputBuffers)
                    {
                        Array.Copy(buf, 0, tail, written, buf.Length);
                        written += buf.Length;
                    }
                }
                outputBuffers.Clear();
            }
            var callback = OnSoundDataReceived;
            if (tail != null && callback != null)
            {
                try
                {
                    callback(tail);
                }
                catch (Exception e)
                {
                    Logging.warn("Voice: the recorder tail flush failed (" + e.GetType().Name + ")");
                }
            }
        }

        public void Dispose()
        {
            stop();
        }

        public bool isRunning()
        {
            return running;
        }

        public void setOnSoundDataReceived(Action<byte[]> on_sound_data_received)
        {
            OnSoundDataReceived = on_sound_data_received;
        }

        private void recordLoop()
        {
            while (running)
            {
                try
                {
                    sendAvailableData();
                }
                catch (Exception e)
                {
                    Logging.error("Exception occured while recording audio stream: " + e);
                }
                Thread.Sleep(10);
            }
            recordThread = null;
        }

        private void encode(byte[] buffer, int offset, int size)
        {
            if (!running)
            {
                return;
            }
            if (size > 0)
            {
                try
                {
                    if (muted)
                    {
                        Array.Clear(buffer, offset, size);   // silence, not a gap
                    }
                    audioEncoder.encode(buffer, offset, size);
                    tapVoiceLevel(buffer, offset, size);   // for a voice message only
                }
                catch (Exception e)
                {
                    Logging.error("Exception occured in encode loop: " + e);
                }
            }
        }

        /** The level (0–100) of one buffer of a voice message, for VoiceClips. It only reads the data, after the encoder got it; a call returns at
         *  the first test. Nothing is logged. */
        private void tapVoiceLevel(byte[] pcm, int offset, int size)
        {
            Action<int>? on_level = voiceLevel;
            if (!voiceMode || on_level == null)
            {
                return;
            }
            try
            {
                on_level(SPIXI.VoiceLevel.fromPcm16Bytes(pcm, offset, size));
            }
            catch (Exception)
            {
            }
        }

        private void sendAvailableData()
        {
            if (!running)
            {
                return;
            }
            byte[] data_to_send = null;
            lock (outputBuffers)
            {
                int total_size = 0;
                foreach (var buf in outputBuffers)
                {
                    total_size += buf.Length;
                }

                if (total_size >= 150)
                {
                    data_to_send = new byte[total_size];
                    int data_written = 0;
                    foreach (var buf in outputBuffers)
                    {
                        Array.Copy(buf, 0, data_to_send, data_written, buf.Length);
                        data_written += buf.Length;
                    }
                    outputBuffers.Clear();
                }
            }
            if (data_to_send != null)
            {
                OnSoundDataReceived(data_to_send);
            }
        }

        public void onEncodedData(byte[] data)
        {
            if (!running && !voiceFlushing)   // during stop() of a voice message the last frames of the encoder still count
            {
                return;
            }
            lock (outputBuffers)
            {
                outputBuffers.Add(data);
            }
        }

    }
}
