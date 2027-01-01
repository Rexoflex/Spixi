using IXICore.Meta;
using NAudio.Wave;
using SPIXI.VoIP;
using System;
using System.Collections.Generic;
using System.Threading;

namespace Spixi
{
    public class SAudioRecorder : IAudioRecorder, IAudioEncoderCallback
    {
        private Action<byte[]> OnSoundDataReceived;

        private WaveIn audioRecorder = null;
        private IAudioEncoder audioEncoder = null;

        bool running = false;
        volatile bool muted = false;   // the microphone data is set to zero, the frames go on

        /* This instance records a VOICE MESSAGE (startVoiceMessage): Opus at voiceBitrate with the VOIP application. WaveIn knows no interruption, so
         * onInterrupted is never called here.
         * false = a call (start). */
        bool voiceMode = false;
        volatile bool voiceFlushing = false;   // true only inside stop() of a voice message
        int voiceBitrate = 0;
        volatile Action<int>? voiceLevel = null;   // the live level of the microphone, for a voice message only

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

        int sampleRate = SPIXI.Meta.Config.VoIP_sampleRate;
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

        public SAudioRecorder()
        {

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
            if(!initRecorder())
            {
                // TODO show notification
                stop();
                return;
            }

            recordThread = new Thread(recordLoop);
            recordThread.Start();
        }

        /* Records a VOICE MESSAGE. With no microphone the recorder stops itself (isRunning() = false), as at the start of a call; VoiceClips reads
         * that as an error. */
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

            lock (outputBuffers)
            {
                outputBuffers.Clear();
            }

            initEncoder("opus");
            if (!initRecorder())
            {
                stop();
                return;
            }

            recordThread = new Thread(recordLoop);
            recordThread.Start();
        }

        private bool initRecorder()
        {
            if (WaveIn.DeviceCount < 1)
            {
                Logging.error("No input devices found.");
                return false;
            }

            audioRecorder = new WaveIn(WaveCallbackInfo.FunctionCallback());
            audioRecorder.WaveFormat = new WaveFormat(sampleRate, 16, channels);
            audioRecorder.DataAvailable += onDataAvailable;

            audioRecorder.BufferMilliseconds = 40;
            audioRecorder.NumberOfBuffers = 4;
            audioRecorder.DeviceNumber = 0;
            audioRecorder.StartRecording();

            return true;
        }

        private void listInputDevices()
        {
            for (int n = 0; n < WaveIn.DeviceCount; n++)
            {
                var deviceInfo = WaveIn.GetCapabilities(n);
                Console.WriteLine($"{n}: {deviceInfo.ProductName}, Channels: {deviceInfo.Channels}");
            }
        }

        private void onDataAvailable(object obj, WaveInEventArgs wave_event)
        {
            encode(wave_event.Buffer, 0, wave_event.BytesRecorded);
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

            if (audioRecorder != null)
            {
                try
                {
                    audioRecorder.StopRecording();
                }
                catch (Exception)
                {

                }
                audioRecorder.Dispose();
                audioRecorder = null;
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
