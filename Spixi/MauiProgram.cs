#if ANDROID
    using Android.App;
    using Android.OS;
#endif

#if WINDOWS
    using Spixi.Platforms.Windows;
#endif

using CommunityToolkit.Maui;
using IXICore;
using IXICore.Meta;
using IXICore.Network;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Compatibility.Hosting;
using Microsoft.Maui.Controls.Hosting;
using Microsoft.Maui.Hosting;
using Microsoft.Maui.LifecycleEvents;
using SPIXI.Meta;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace Spixi;

public static class MauiProgram
{
    public static int ActiveActivityCount;
    private static CancellationTokenSource _shutdownCts;

    public static MauiApp CreateMauiApp()
    {
        SPIXI.P1Perf.cold(SPIXI.ColdMark.MauiIn);   // ★ coldstart1 (#1680)
        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .UseMauiCompatibility()
            .UseMauiCommunityToolkit()
            .ConfigureFonts(fonts =>
            {
                fonts.AddFont("OpenSans-Regular.ttf", "OpenSansRegular");
                fonts.AddFont("OpenSans-Semibold.ttf", "OpenSansSemibold");
            })
            .ConfigureMauiHandlers((handlers) =>
            {
#if ANDROID
                //handlers.AddHandler(typeof(WebView), typeof(Spixi.Platforms.Android.Renderers.MyWebViewHandler));
                handlers.AddCompatibilityRenderer(typeof(WebView), typeof(Spixi.Platforms.Android.Renderers.SpixiWebviewRenderer2));
#endif

#if IOS || MACCATALYST
                // ★ A-14 (#1245, D25): the Mac gets the SAME handler — the resource allow-list + the http/https
                // navigation block (the mini-app WebView included). Needs Platforms/iOS/iOSWebViewHandler.cs compiled
                // for maccatalyst (Spixi.csproj target, lead) + a Mac build + walk + the BE review.
                handlers.AddHandler(typeof(WebView), typeof(Spixi.Platforms.iOS.iOSWebViewHandler));
#endif

#if WINDOWS
                handlers.AddHandler(typeof(WebView), typeof(WindowsWebViewHandler));
#endif
            })
            .ConfigureLifecycleEvents(events =>
            {
#if ANDROID
                events.AddAndroid(android =>
                {
                    android.OnCreate((activity, bundle) =>
                    {
                        Interlocked.Increment(ref ActiveActivityCount);
                        Logging.info($"{activity.GetType().Name} created. Active count = {ActiveActivityCount}");

                        // Cancel any pending shutdown if a new activity starts
                        _shutdownCts?.Cancel();
                        if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.onActivityCreate();   // cancels a young push-started entry
                    });

                    android.OnApplicationCreate(app => { if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.onBackground("start"); });   // a push started the node: OnPause never runs

                    android.OnDestroy((activity) =>
                    {
                        var count = Math.Max(0, Interlocked.Decrement(ref ActiveActivityCount));
                        Logging.info($"{activity.GetType().Name} destroyed. Active count = {count}");

                        if (count <= 0 && !activity.IsChangingConfigurations && !App.isInForeground)
                        {
                            Logging.info("Last activity destroyed and app in background - scheduling delayed shutdown");

                            _shutdownCts = new CancellationTokenSource();
                            var token = _shutdownCts.Token;

                            Task.Run(async () =>
                            {
                                try
                                {
                                    await Task.Delay(1000, token); // 1 second debounce
                                    if (!token.IsCancellationRequested && !App.isInForeground)
                                    {
                                        Logging.info("No new activity started and still in background - shutting down Node");
                                        await App.Shutdown();
                                    }
                                    else
                                    {
                                        Logging.info("Shutdown canceled - app returned to foreground");
                                    }
                                }
                                catch (TaskCanceledException)
                                {
                                    Logging.info("Shutdown canceled - new activity started");
                                }
                            }, token);
                        }
                        else
                        {
                            Logging.info($"OnDestroy ignored - remaining activities: {count}, " +
                                         $"IsChangingConfigurations={activity.IsChangingConfigurations}, " +
                                         $"isInForeground={App.isInForeground}");
                        }
                    });

                    android.OnResume((activity) =>
                    {
                        SPIXI.BackgroundMemory.onResume();   // first: a pending background collection is refused from here on
                        if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.onResume();   // before Node.resume: the network back as it was
                        Logging.info("Android OnResume - ensuring Node is running");
                        App.isInForeground = true;
                        Node.resume();

                        // Cancel any pending shutdown when activity resumes
                        _shutdownCts?.Cancel();
                        
                        App.EnsureNodeRunning();
                        NetworkClientManager.wakeReconnectLoop();
                        StreamClientManager.wakeReconnectLoop();
                        PresenceList.forceSendKeepAlive = true;
                    });

                    android.OnPause((activity) =>
                    {
                        Logging.info("Android OnPause - app going to background");
                        App.isInForeground = false;
                        SPIXI.CommunityApp.background(); SPIXI.CoreMessageWriter.writeArrivalsNow();   // ★ 7b (#1223 (a)): pending arrivals first, then the plain flush
                        IxianHandler.localStorage?.flush();
                        Node.pause();
                        if (SPIXI.NetPauseFlags.Pause && !SPIXI.NetPauseAndroid.visible(activity)) SPIXI.NetPauseAndroid.Driver.onBackground("screen");   // the pause timer starts
                        SPIXI.BackgroundMemory.onPause();   // MemoryFlags.MemCollect: one collection about 3 s into the background
                    });

                    android.OnApplicationLowMemory(app =>
                    {
                        Node.onLowMemory();
                        Logging.warn("Android OnApplicationLowMemory");
                    });

                    android.OnApplicationTrimMemory((app, level) =>
                    {
                        if (level == Android.Content.TrimMemory.RunningLow
                            || level == Android.Content.TrimMemory.RunningCritical)
                        {
                            Node.onLowMemory();
                            Logging.warn($"Android OnApplicationTrimMemory Trim Memory Level {level}");
                        }
                    });
                });
#endif

#if IOS
                events.AddiOS(ios =>
                {
                    ios.WillTerminate(async (app) =>
                    {
                        Logging.info("iOS WillTerminate shutting down Node");
                        await App.Shutdown();
                    });

                    ios.OnActivated((app) =>
                    {
                        Logging.info("iOS OnActivated ensuring Node is running");
                        App.isInForeground = true;
                        Node.resume();
                        App.EnsureNodeRunning();
                        NetworkClientManager.wakeReconnectLoop();
                        StreamClientManager.wakeReconnectLoop();
                    });
                });
#endif

#if WINDOWS
                events.AddWindows(windows =>
                {
                    windows.OnClosed(async (window, args) =>
                    {
                        Logging.info("Windows OnWindowClosed - shutting down Node");
                        await App.Shutdown();
                    });

                    windows.OnWindowCreated((window) =>
                    {
                        Logging.info("Windows OnWindowCreated - ensuring Node is running");
                        App.isInForeground = true;
                        Node.resume();
                        App.EnsureNodeRunning();
                        /* ★ #505: the desktop app lock is driven by INPUT IDLE, not by
                         * window deactivation — MAUI raises OnSleep when the window merely
                         * loses focus, and a deactivated window is still on screen. See
                         * SDesktopIdle for the whole model. Idempotent. */
                        Spixi.SDesktopIdle.start();
                    });
                });
#endif
            });

        SPIXI.P1Perf.cold(SPIXI.ColdMark.MauiBuild);   // ★ coldstart1 (#1680)
        return builder.Build();
    }
}
