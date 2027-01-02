# local-nuget

A NuGet source of this repository; `nuget.config` names it.

`RocksDB.0.0.42.nupkg` is the RocksDB wrapper for Android and iOS. nuget.org does not have it: without this file the restore warns
NU1603 and takes another version. Windows takes the public package, and the Mac compiles its own copy
(`Spixi/Platforms/MacCatalyst/NativeLibraries/README.md`).
