// The Mac compiles this file too (Spixi.csproj, target SpixiMacUsesAppleWebViewHandler): a change here changes both.
using AVFoundation;
using Foundation;
using IXICore.Meta;
using Spixi.VoIP;
using SPIXI.VoIP;
using System;
using System.Runtime.InteropServices;

namespace Spixi
{
    public class SAudioPlayer : IAudioPlayer, IAudioDecoderCallback
    {
        private AVAudioEngine audioEngine = null;
        private AVAudioPlayerNode audioPlayer = null;
        private AVAudioFormat inputAudioFormat = null;
        // Each read of AVAudioEngine.OutputNode or MainMixerNode makes a .NET object that holds the node. They are kept here and released in stop()
        // BEFORE the engine: when the garbage collector frees one after the engine, the node uses the engine that is gone, and the app ends.
        private AVAudioOutputNode outputNode = null;
        private AVAudioMixerNode mainMixer = null;

        private IAudioDecoder audioDecoder = null;

        private bool running = false;

        int sampleRate = SPIXI.Meta.Config.VoIP_sampleRate;
        int bitsPerSample = SPIXI.Meta.Config.VoIP_bitsPerSample;
        int channels = SPIXI.Meta.Config.VoIP_channels;

        private static SAudioPlayer _singletonInstance;

        private PlaybackCatchupController playbackCatchupController = new PlaybackCatchupController();
        private AVAudioUnitTimePitch timePitchNode;
        private long totalFramesWritten = 0;

        /* This instance plays a VOICE MESSAGE (startVoiceMessage): the Playback category (the loudspeaker or a headset; the usual output of
         * PlayAndRecord is the ear speaker), the sample rate of the device is not changed, no catch-up, and an observer for interruptions. false = a
         * call (start). */
        private bool voiceMode = false;
        private Action? voiceInterrupted = null;
        private NSObject? voiceInterruptionObserver = null;
        public static SAudioPlayer Instance()
        {
            if (_singletonInstance == null)
            {
                _singletonInstance = new SAudioPlayer();
            }
            return _singletonInstance;
        }

        public void start(string codec)
        {
            if (running)
            {
                Logging.warn("Audio player is already running.");
                return;
            }

            running = true;
            voiceMode = false;   // a call

            initPlayer();
            initDecoder(codec);
        }

        /* Plays a VOICE MESSAGE: Opus, 16 kHz mono, in the Playback category (the loudspeaker; the sound of other apps is interrupted, not mixed). No
         * catch-up: VoiceClips writes in real time. An interruption of the audio session (a phone call, another app) calls onInterrupted. */
        public void startVoiceMessage(Action? onInterrupted)
        {
            if (running)
            {
                Logging.warn("Audio player is already running.");
                return;
            }

            running = true;
            voiceMode = true;
            voiceInterrupted = onInterrupted;

            initPlayer();
            setVolume(1.0f);   // the volume of the system alone sets the level (for a call initPlayer also scales the node by it)
            initDecoder("opus");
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
        }

        private void initPlayer()
        {
            audioEngine = new AVAudioEngine();
            NSError error = new NSError();
            if (voiceMode)
            {
                // A voice message: Playback = the loudspeaker. The sample rate of the device stays as it is; the mixer of the engine converts the 16
                // kHz input.
                AVAudioSession.SharedInstance().SetCategory(AVAudioSessionCategory.Playback, (AVAudioSessionCategoryOptions)0);
                AVAudioSession.SharedInstance().SetActive(true);
            }
            else
            {
                if (!AVAudioSession.SharedInstance().SetPreferredSampleRate(sampleRate, out error))
                {
                    throw new Exception("Error setting preffered sample rate for player: " + error);
                }
                AVAudioSession.SharedInstance().SetCategory(AVAudioSessionCategory.PlayAndRecord, AVAudioSessionCategoryOptions.InterruptSpokenAudioAndMixWithOthers);
                AVAudioSession.SharedInstance().SetActive(true);
            }

            audioPlayer = new AVAudioPlayerNode();
            setVolume(AVAudioSession.SharedInstance().OutputVolume);
            inputAudioFormat = new AVAudioFormat(AVAudioCommonFormat.PCMFloat32, sampleRate, (uint)channels, true);
            
            timePitchNode = new AVAudioUnitTimePitch();
            timePitchNode.Rate = 1.0f;
            
            audioEngine.AttachNode(audioPlayer);
            audioEngine.AttachNode(timePitchNode);

            audioEngine.Connect(audioPlayer, timePitchNode, inputAudioFormat);
            mainMixer = audioEngine.MainMixerNode;
            outputNode = audioEngine.OutputNode;
            audioEngine.Connect(timePitchNode, mainMixer, inputAudioFormat);

            audioEngine.Prepare();
            if (!audioEngine.StartAndReturnError(out error))
            {
                throw new Exception("Error starting playback audio engine: " + error);
            }
            audioPlayer.Play();
        }

        private void initDecoder(string codec)
        {
            switch (codec)
            {
                case "opus":
                    initOpusDecoder();
                    break;

                default:
                    throw new Exception("Unknown player codec selected " + codec);
            }
        }

        private void initOpusDecoder()
        {
            audioDecoder = new OpusDecoder(sampleRate, channels, this, OpusDecoderReturnType.floats);
            audioDecoder.start();
        }

        public int write(byte[] audio_data)
        {
            if (!running)
            {
                return 0;
            }
            if (audioPlayer != null && running)
            {
                decode(audio_data);
                return audio_data.Length;
            }
            return 0;
        }

        public void stop()
        {
            if (!running)
            {
                return;
            }

            running = false;

            totalFramesWritten = 0;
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

            if (audioPlayer != null)
            {
                try
                {
                    audioPlayer.Stop();
                    audioPlayer.Reset();
                }
                catch (Exception)
                {

                }

                audioPlayer.Dispose();
                audioPlayer = null;
            }

            if (audioDecoder != null)
            {
                audioDecoder.stop();
                audioDecoder.Dispose();
                audioDecoder = null;
            }

            if (audioEngine != null)
            {
                try
                {
                    audioEngine.Stop();
                    audioEngine.Reset();
                }
                catch (Exception)
                {

                }

                // The node objects go while the engine is still there.
                outputNode?.Dispose();
                outputNode = null;
                mainMixer?.Dispose();
                mainMixer = null;
                audioEngine.Dispose();
                audioEngine = null;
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

        public void Dispose()
        {
            stop();
        }

        public bool isRunning()
        {
            return running;
        }

        private void decode(byte[] data)
        {
            if (!running)
            {
                return;
            }
            audioDecoder.decode(data);
        }

        public void onDecodedData(byte[] data)
        {
            throw new NotImplementedException();
        }

        public void setVolume(float volume)
        {
            if (audioPlayer != null)
            {
                audioPlayer.Volume = volume;
            }
        }

        public void onDecodedData(float[] data)
        {
            if (!running || audioPlayer == null)
            {
                return;
            }

            int frames = data.Length / channels;
            if (frames <= 0)
            {
                return;
            }

            var buffer = new AVAudioPcmBuffer(inputAudioFormat, (uint)frames)
            {
                FrameLength = (uint)frames
            };

            var basePtr = buffer.FloatChannelData;
            if (basePtr == IntPtr.Zero)
            {
                buffer.Dispose();
                return;
            }

            IntPtr channelPtr = Marshal.ReadIntPtr(basePtr, 0);

            Marshal.Copy(data, 0, channelPtr, data.Length);

            if (voiceMode)
            {
                // No catch-up: VoiceClips writes in real time.
                timePitchNode.Rate = 1.0f;
                audioPlayer.ScheduleBuffer(buffer, () =>
                {
                    buffer.Dispose();
                });
                totalFramesWritten += buffer.FrameLength;
                return;
            }

            long playedFrames = 0;
            var outNode = outputNode;
            using (var lastRenderTime = outNode?.LastRenderTime)
            {
                if (lastRenderTime != null)
                {
                    using (var playerTime = audioPlayer.GetPlayerTimeFromNodeTime(lastRenderTime))
                    {
                        if (playerTime != null)
                            playedFrames = playerTime.SampleTime;
                    }
                }
            }

            long queuedFrames = Math.Max(totalFramesWritten - playedFrames, 0);
            double queuedSeconds = (double)queuedFrames / sampleRate;

            var catchup = playbackCatchupController.Update(queuedSeconds);
            bool shouldDrop = false;

            switch (catchup.Type)
            {
                case PlaybackCatchupType.Drop:
                    timePitchNode.Rate = catchup.Speed;
                    if (Random.Shared.NextDouble() < 0.10)
                    {
                        Logging.warn($"VoIP Dropping frame, avg {playbackCatchupController.GetAverageLatency() * 1000:F0}ms");
                        shouldDrop = true;
                    }
                    break;

                case PlaybackCatchupType.SpeedUp:
                    timePitchNode.Rate = catchup.Speed;
                    break;

                case PlaybackCatchupType.Normal:
                    timePitchNode.Rate = 1.0f;
                    break;
            }

            if (!shouldDrop)
            {
                audioPlayer.ScheduleBuffer(buffer, () =>
                {
                    buffer.Dispose();
                });

                totalFramesWritten += buffer.FrameLength;
            }
            else
            {
                buffer.Dispose();
            }
        }


        public void onDecodedData(short[] data)
        {
            throw new NotImplementedException();
        }

    }
}
