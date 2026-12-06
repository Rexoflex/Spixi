# Debug builds only: Android refuses `run-as` on the Release walk build (made with -c Release -p:SpixiDevCoexist=true:
# "run-as: package not debuggable"); the walk turns the switches with the Developer rows (ixian:devflash:<name>:<0|1>).
# The memlean walk's switch door (docs/walk-memlean.md, card A-SW): sets the three memory switches of the dev build in the
# file of MAUI's Preferences.Default (Android's default shared preferences, <package>_preferences.xml) — 0 = OFF, 1 = ON.
# It never opens another file: the MAUI secure store (<package>.microsoft.maui.essentials.preferences.xml, the wallet
# password) is not touched. The app reads the switches at its next start; a stored 0 acts only with Developer mode on.
# The walk pushes this file, then the phone's shell feeds it to a shell that runs as the app (only a Debug build allows
# `run-as`), with the app stopped:
#   adb -d push walk-switches.sh /data/local/tmp/memlean-switches.sh
#   adb -d shell am force-stop com.ixilabs.spixi.dev
#   adb -d shell "run-as com.ixilabs.spixi.dev sh -s 0 < /data/local/tmp/memlean-switches.sh"
# Every other line of the file stays as it is; the new file is private to the app (umask 077) and replaces the old one
# only after a check (the three lines once, one </map>, every other line kept); a failed step leaves the file as it was.
# Prints one line:
# "memlean-switches: OK set=<v> count=3" or a FAIL line.
umask 077
v="$1"
case "$v" in 0|1) ;; *) echo "memlean-switches: FAIL usage (0 or 1)"; exit 2 ;; esac
f="${MEMLEAN_PREFS_DIR:-/data/data/com.ixilabs.spixi.dev/shared_prefs}/com.ixilabs.spixi.dev_preferences.xml"
if [ ! -f "$f" ]; then echo "memlean-switches: FAIL no preference file"; exit 3; fi
if [ "$(grep -c '</map>' "$f")" != 1 ] || ! grep -q '^ *</map> *$' "$f"; then echo "memlean-switches: FAIL map end"; exit 4; fi
trap 'rm -f "$f.memlean"' HUP INT TERM
while IFS= read -r line || [ -n "$line" ]; do
  case "$line" in
    *'<int name="flagMemCollect" '*|*'<int name="flagCacheTrim" '*|*'<int name="flagInvSkipBlock" '*) ;;
    *'</map>'*) printf '    <int name="flagMemCollect" value="%s" />\n    <int name="flagCacheTrim" value="%s" />\n    <int name="flagInvSkipBlock" value="%s" />\n%s\n' "$v" "$v" "$v" "$line" ;;
    *) printf '%s\n' "$line" ;;
  esac
done < "$f" > "$f.memlean" || { echo "memlean-switches: FAIL write"; rm -f "$f.memlean"; exit 5; }
n=$(grep -c -e '<int name="flagMemCollect" value="'"$v"'" />' -e '<int name="flagCacheTrim" value="'"$v"'" />' -e '<int name="flagInvSkipBlock" value="'"$v"'" />' "$f.memlean")
if [ "$n" != 3 ] || [ "$(grep -c '</map>' "$f.memlean")" != 1 ] || [ "$(grep -v -c -e 'name="flagMemCollect"' -e 'name="flagCacheTrim"' -e 'name="flagInvSkipBlock"' "$f")" != "$(grep -v -c -e 'name="flagMemCollect"' -e 'name="flagCacheTrim"' -e 'name="flagInvSkipBlock"' "$f.memlean")" ]; then
  echo "memlean-switches: FAIL check (the file is not changed)"; rm -f "$f.memlean"; exit 7
fi
mv "$f.memlean" "$f" || { echo "memlean-switches: FAIL move"; rm -f "$f.memlean"; exit 6; }
trap - HUP INT TERM
c=$(grep -c -e 'name="flagMemCollect" value="'"$v"'"' -e 'name="flagCacheTrim" value="'"$v"'"' -e 'name="flagInvSkipBlock" value="'"$v"'"' "$f")
echo "memlean-switches: OK set=$v count=$c"
