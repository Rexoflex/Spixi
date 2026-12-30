// "The Mac compiles the iPhone file": true when the target of Spixi.csproj that adds files of Platforms/iOS to the Mac build
// names Platforms/iOS/<name>, that file is there, and Platforms/MacCatalyst has no file of that name. Then a check that reads the
// iPhone file holds for the Mac too.
// It reads text: it does not see a Remove, or a second target, that takes the file out again; the hash of the project file in
// pins-macsign/a-sign does.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stripXmlComments } from './strip-xml-comments.mjs';

const TARGET = /<Target Name="SpixiMacUsesAppleWebViewHandler" AfterTargets="_MauiRemovePlatformCompileItems" Condition="\$\(TargetFramework\.Contains\('-maccatalyst'\)\)">\s*<ItemGroup>([\s\S]*?)<\/ItemGroup>\s*<\/Target>/;

/** The names of the iPhone files that the Mac compiles, in the order of the project file ([] when the target is not there). */
export function phoneFilesOfMac(root) {
  const m = TARGET.exec(stripXmlComments(readFileSync(join(root, 'Spixi/Spixi.csproj'), 'utf8')));
  return m ? [...m[1].matchAll(/<Compile Include="Platforms\\iOS\\([^"\\]+)" \/>/g)].map((x) => x[1]) : [];
}

export function macUsesPhoneFile(root, name) {
  return phoneFilesOfMac(root).includes(name) && existsSync(join(root, 'Spixi/Platforms/iOS', name))
    && !existsSync(join(root, 'Spixi/Platforms/MacCatalyst', name));
}
