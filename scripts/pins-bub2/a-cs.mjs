/* The C# side of the album and of the photo in full screen, and its texts. SOURCE TEXT. Breaks: breaks.mjs.
 *   C1 the platforms: what each one offers; Android writes into the gallery only from Android 10 on, into Pictures/Spixi, behind "is_pending", and takes a failed copy back; Windows asks for a folder and
 *      copies with copyInto; the iPhone has no Save · C2 the page: one branch for the two verbs, a path only from localPathOf, no word of the page in a file name · C3 the own code message in the
 *      chats list: no word, no space before it · C4 the switch: read once, asked at two places, its Developer row right behind agentwork · C5 the texts: in all 14 languages, with the same placeholders, none
 *      English by accident; the words of the old viewer and of the old button are gone.
 * LIMITS (source text): no compiler of a platform and no device here, so a wrong name of an Android, Windows or Apple call is for the build and the walk. What the page does with ids, answers and names is
 *   EXECUTED in scripts/csh/PhotoViewTests.cs. Not seen: a second writer that builds its own path. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join } = h;
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => stripCode(raw(f)).replace(/\s+/g, ' ');
  const row = (id, text, o) => { const bad = Object.keys(o).filter((k) => !o[k]); ok(!bad.length, 'bub2 (' + id + '): ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const P = (p) => rd('Spixi/Platforms/' + p + '/SFileOperations.cs'), A = P('Android'), W = P('Windows'), M = P('MacCatalyst'), I = P('iOS');
  const count = (t, s) => t.split(s).length - 1;
  row('C1', 'what each platform can do with a photo', {
    android: A.includes('HasGallery => Build.VERSION.SdkInt >= BuildVersionCodes.Q;') && A.includes('PhotoCaps => HasGallery ? ",savePhoto,savePhotos,sharePhotos" : ",savePhoto,sharePhotos";') && A.includes('if (HasGallery) return Task.Run(() => toGallery(filepath, name)'),
    gallery: A.includes('about.Put("_display_name", SPIXI.PhotoRules.SafeFileName(name));') && A.includes('about.Put("relative_path", "Pictures/Spixi");') && A.indexOf('"is_pending", 1') < A.indexOf('gallery.Insert(') && A.indexOf('from.CopyTo(to);') < A.indexOf('"is_pending", 0') && /catch \(Exception e\) \{ Logging\.warn\([^;]*\); try \{ if \(entry != null\) gallery\.Delete\(entry, null, null\); \}/.test(A),
    stagedShare: A.includes('files.ConvertAll(f => stageForShare(context, f.path))'),
    windows: W.includes('PhotoCaps = ",savePhoto,savePhotos,sharePhotos";') && W.includes('if (picked.IsCancelled) return (0, 0);') && W.includes('S11MediaRules.copyInto(folder, f.path, f.name); done++;') && count(W, 'FolderPicker.Default.PickAsync(') === 1,
    mac: M.includes('PhotoCaps => SPIXI.MacfixaFlags.MacSaveToFolder ? ",savePhoto,savePhotos,sharePhotos" : ",sharePhotos";'),
    iphone: I.includes('PhotoCaps = ",sharePhotos";'),
  });
  const PH = rd('Spixi/Pages/Chat/SingleChatPage.Photos.cs'), CH = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs');
  row('C2', 'the page names messages, C# names files', {
    branch: count(CH, 'else if (onPhotosVerb(current_url)) { }') === 1 && count(CH, 'onSavePhoto(') === 1, path: count(PH, 'SharedItems.localPathOf(fm)') === 1 && !/Path\.|File\.|Directory\./.test(PH), shown: count(PH, 'friend?.getMessage(selectedChannel, ') === 1,
    push: count(PH, 'Utils.sendUiCommand(this, "photosDone"') === 3 && count(PH, 'Utils.sendUiCommand(this, "savePhotoFailed")') === 1, quiet: [...PH.matchAll(/Logging\.\w+\(([^;]*)\);/g)].every((m) => /^"[^"]*"( \+ e\.GetType\(\)\.Name)?$/.test(m[1])),
  });
  const HP = rd('Spixi/Pages/Home/HomePage.xaml.cs');
  row('C3', 'an own block of code shows as code in the chats list', { word: HP.includes('if (lastmsg.localSender && !skipSelfPrefix && !isRoomRow && SpixiLocalization._SL("index-excerpt-self") is { Length: > 0 } self)') && HP.includes('excerpt = self + " " + excerpt;'), once: count(HP, '"index-excerpt-self"') === 1 });
  const all = (dir) => readdirSync(join(root, dir), { recursive: true }).map(String).filter((f) => f.endsWith('.cs')), users = all('Spixi').filter((f) => !/[\\/](obj|bin)[\\/]/.test(f) && /AlbumGeoFlags\.On\b/.test(raw('Spixi/' + f))).map((f) => f.split(/[\\/]/).pop()).sort().join();
  const dev = [...(/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(raw('src/shells/dev.html')) || ['', ''])[1].matchAll(/\['([a-z0-9]+)', '((?:[^'\\]|\\.)*)'\]/g)].find((m, i, all) => i && all[i - 1][1] === 'agentwork') || ['', '', ''];   // right behind agentwork
  row('C4', 'one switch for the album that keeps its size', { read: count(rd('Spixi/Utils/SpixiFlags.cs'), 'AlbumGeoFlags.read();') === 1, users: users === 'SPhotoGroups.cs,SingleChatPage.xaml.cs', row: dev[1] === 'albumgeo' && dev[2].includes('— flagD2AlbumGeo (next start)') });
  const L = readdirSync(join(root, 'src/strings')).filter((f) => /^[a-z]{2}-[a-z]{2}\.json$/.test(f)).map((f) => [f.slice(0, 5), JSON.parse(raw('src/strings/' + f))]), en = L.find(([l]) => l === 'en-us')[1];
  const NEW = { countOf: '{i} of {n}', eventAddedYou: 'added you to this group', eventConnected: 'You are now connected', fileName: 'File name', photoNotShared: 'Sharing did not work.', photoSaved: 'Photo saved', photosSaveAll: 'Save all photos ({n})', photosSaved: 'Photos saved ({n})', photosSavedSome: 'Saved: {n}. Not saved: {m}.', photosShareAll: 'Share all photos ({n})', share: 'Share' };
  const holes = (t) => (String(t).match(/\{\w+\}/g) || []).sort().join(), bad = [];
  for (const [l, d] of L) for (const [k, t] of Object.entries(NEW)) if (!d[k] || holes(d[k]) !== holes(t) || (l !== 'en-us' && d[k] === t)) bad.push(l + '.' + k);
  row('C5', 'the new texts in 14 languages: ' + bad.join(), { en: Object.entries(NEW).every(([k, t]) => en[k] === t), all: L.length === 14 && !bad.length, gone: ['photosDownloadAll', 'photosDownloadAllSize', 'photoOfCount', 'nextPhoto', 'previousPhoto'].every((k) => L.every(([, d]) => !(k in d))) });
}
