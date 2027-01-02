# RocksDB for the Mac

The Mac app needs `librocksdb.dylib` in this folder. It is not in the repository: make it once on each Mac, as below. Without it the
build passes, and the app fails when it opens its database.

The public NuGet package `RocksDB` has a library for macOS. An app of Mac Catalyst may load only a library that is stamped for Mac
Catalyst, so `vtool` stamps a copy.

## Make the library

```sh
curl -L -o /tmp/rocksdb.nupkg https://www.nuget.org/api/v2/package/RocksDB/10.4.2.64152
unzip -o /tmp/rocksdb.nupkg 'runtimes/osx-*/native/librocksdb.dylib' -d /tmp/rocksdb
SRC=/tmp/rocksdb/runtimes/osx-arm64/native/librocksdb.dylib
OUT=Spixi/Platforms/MacCatalyst/NativeLibraries/librocksdb.dylib
cp "$SRC" "$OUT"
xcrun vtool -set-build-version maccatalyst 15.0 15.0 -replace -output "$OUT" "$OUT"
xcrun vtool -show-build "$OUT"    # platform MACCATALYST, minos 15.0
```

15.0 is `SupportedOSPlatformVersion` in `Spixi.csproj`. This is the library for a Mac with Apple Silicon; on an Intel Mac take
`osx-x64`. A Release build is made for both, so it needs both: stamp each one, then
`lipo -create -output librocksdb.dylib librocksdb-x64.dylib librocksdb-arm64.dylib`.

## Check it

```sh
dotnet build Spixi/Spixi.csproj -f net10.0-maccatalyst -c Debug
```

Start the app. It must get past `RocksDBStorage.prepareStorageInternal`.
- An error with `dlopen:` names the path that was tried: the library is not in `Contents/MonoBundle/` of the built app, or its stamp is wrong.
- `DllNotFoundException: kernel32` means that the wrapper is not the one of `../RocksDbSharp`.

## The wrapper in `../RocksDbSharp`

It is `csharp/src` of `https://github.com/curiosity-ai/rocksdb-sharp` at commit `f1cf0ba0306fa01b55efa2292c1cc44ee3192b88`, for
RocksDB 10.4.2, under BSD-2-Clause (`RocksDbSharp/LICENSE`). `AutoNativeImport.cs` has an MIT notice of its own.

Each file starts with a short header that ends in `#nullable disable`. Below it the text is the one of the source, but for
`AutoNativeImport.cs`: there `Auto.Import` takes Mac Catalyst for a Posix system, and `GetRuntimeId` names the folder `osx` for it.
`MANIFEST.sha256` has the hash of each file below its header.
