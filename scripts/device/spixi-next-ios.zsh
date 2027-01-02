#!/bin/zsh
# spixi-next-ios.zsh - builds Spixi Next for the iPhone (a second app beside Spixi, docs/be-review-pack/P189-spixi-next-iphone.md) on this Mac, for TestFlight.
# Run: zsh scripts/device/spixi-next-ios.zsh <step>
#   look        is all there: Xcode, .NET, a clean folder, the certificate, the two profiles. It changes nothing.
#   build [N]   look, then a store Release build, then check. N is the build number: App Store Connect takes each number one time only. Without N: one more
#               than the last package (last-build.txt in the output folder), the first time the number in Spixi/SpixiNext.targets.
#   check       reads the newest package once more.
# It sends nothing: the package goes to Apple with the app Transporter, by hand. It makes no certificate and no profile, and asks for no password (macOS can
# ask one time if codesign may use the key).
# Output: the folder spixi-next-ios beside the clone: the package, spixi-next-ios-<step>.txt with the facts and the result, spixi-next-ios-build-log.txt.
# The ids and the names of the signing are read from Spixi/SpixiNext.targets. Each step ends with one line: RESULT=PASS or RESULT=FAIL.
emulate -R zsh
setopt no_unset pipe_fail null_glob extended_glob
export LC_ALL=C
step=${1:-}
repo=${0:A:h:h:h}
targets=$repo/Spixi/SpixiNext.targets
out=${repo:h}/spixi-next-ios
last=$out/last-build.txt
log=$out/spixi-next-ios-build-log.txt
facts=()
bad=()
note=''
[[ $step == (look|build|check) ]] || { print 'Give a step: look, build or check.'; exit 2; }
[[ -f $targets ]] || { print 'STOP: this folder has no Spixi Next. Take the branch that holds it.'; exit 2; }
mkdir -p $out
tmp=$(mktemp -d) || exit 2
trap 'rm -rf "${tmp:?}"/spixi-next; rmdir "${tmp:?}"' EXIT
work=$tmp/spixi-next
mkdir $work

fact() { facts+=("$1=$2") }
need() { [[ $1 == 0 ]] || bad+=("$2") }                                       # need $? 'what is wrong'
pl() { [[ -s $1 ]] && /usr/libexec/PlistBuddy -c "Print :$2" "$1" 2>/dev/null }               # a value of a property list, empty when it is not there
prop() { sed -n "s/.*<$1[^>]*>\([^<]*\)<.*/\1/p" $targets | sed -n "${2}p" }  # the text of a property in SpixiNext.targets, the n-th place
finish() {
  local line="RESULT=PASS $1"
  (( $#bad )) && line="RESULT=FAIL ${(j:; :)bad}"
  print -rl -- "time_utc=$(date -u '+%Y-%m-%d %H:%M:%S')" $facts $line$note > $out/spixi-next-ios-$step.txt
  print -r -- "$line$note"
  (( $#bad == 0 ))
}

id=$(prop SpixiNextId 1)
ext=$id.Spixi-PushService
group=group.$id
cert=$(prop SpixiNextCertificate 1)
profile=$(prop SpixiNextProfile 1)
extProfile=$(prop SpixiNextProfile 2)
version=$(sed -n 's/.*<ApplicationDisplayVersion>\([0-9.]*\)<.*/\1/p' $repo/Spixi/Spixi.csproj)
[[ -n $id && -n $cert && -n $profile && -n $extProfile && -n $version ]] || { print 'STOP: SpixiNext.targets has another form than this script knows.'; exit 2; }

# The newest profile with this name (the build takes the newest too): for the right app, with the group, for the store, not out of date, and made with a
# certificate that is on this Mac with its key.
look_profile() {   # name, id, yes = it must have the push
  local f p=$work/profile.plist newest=$work/$2.plist made='' when='' data one=1
  for f in $HOME/Library/Developer/Xcode/UserData/Provisioning\ Profiles/*.mobileprovision $HOME/Library/MobileDevice/Provisioning\ Profiles/*.mobileprovision; do
    security cms -D -i $f > $p 2>/dev/null || continue
    [[ $(pl $p Name) == $1 ]] || continue
    made=$(sed -n '/<key>CreationDate</{n;s/.*<date>\(.*\)<.*/\1/p;}' $p)
    [[ -z $when || $made > $when ]] && { when=$made; cp $p $newest }
  done
  [[ -n $when ]] || { bad+=("no profile with the name $1 on this Mac"); return }
  [[ $(pl $newest Entitlements:application-identifier) == *.$2 ]]; need $? "the profile $1 is not for $2"
  [[ " $(pl $newest Entitlements:com.apple.security.application-groups | tr -s ' \n' ' ') " == *" $group "* ]]; need $? "the profile $1 does not have the group $group"
  [[ -z $(pl $newest ProvisionedDevices) && -z $(pl $newest ProvisionsAllDevices) ]]; need $? "the profile $1 is not of the kind App Store Connect"
  [[ $3 != yes || $(pl $newest Entitlements:aps-environment) == production ]]; need $? "the profile $1 does not have push for production"
  [[ $(sed -n '/<key>ExpirationDate</{n;s/.*<date>\(.*\)<.*/\1/p;}' $newest) > $(date -u +%Y-%m-%dT%H:%M:%SZ) ]]; need $? "the profile $1 is out of date"
  data=$(tr -d ' \t\n' < $newest)
  data=${data#*'<key>DeveloperCertificates</key><array>'}
  for f in ${(s:</data>:)${data%%'</array>'*}}; do
    made=$(print -rn -- ${f#'<data>'} | base64 --decode | shasum)
    [[ ${(U)keys} == *${${(U)made}%% *}* ]] && one=0
  done
  need $one "the certificate of the profile $1 is not on this Mac with its key"
}

look() {
  local x core=${repo:h}/Ixian-Core changed
  x=$(xcodebuild -version 2>/dev/null | sed -n 's/^Xcode \([0-9]*\).*/\1/p')
  fact xcode "$(xcodebuild -version 2>/dev/null | tr '\n' ' ')"
  (( ${x:-0} >= 26 )); need $? 'Xcode 26 or newer is not there (App Store Connect takes no older one)'
  for x in dotnet node git codesign; do (( $+commands[$x] )); need $? "$x is not there"; done
  fact dotnet "$(dotnet --version 2>/dev/null)"
  dotnet workload list 2>/dev/null | grep -E '^(maui|ios)' > /dev/null; need $? '.NET has no workload maui'
  # The name of the package holds the commit, so the folder must be exactly that commit, with no ignored file in what the app packs whole.
  fact branch "$(git -C $repo rev-parse --abbrev-ref HEAD)"
  fact head "$(git -C $repo rev-parse HEAD)"
  x=$({ git -C $repo status --porcelain -- Spixi Spixi-PushService scripts nuget.config local-nuget; git -C $repo status --porcelain --ignored -- Spixi/Resources | grep '^!!' | grep -vE '^!! Spixi/Resources/(AppIcon/.*)?\.DS_Store$' } | sed -n 1p)
  [[ -z $x ]]; need $? "the folder has changed or new files that are in no commit, the first: $x"
  if [[ -d $core ]]; then
    changed=$(git -C $core status --porcelain --untracked-files=no | wc -l | tr -d ' ')
    fact coreHead "$(git -C $core rev-parse HEAD)"
    fact coreChanged $changed
    (( changed )) && note=" - NOTE: Ixian-Core has $changed changed files on this Mac. For your own test only: ask the main chat before you send this package."
  else
    bad+=('the folder Ixian-Core is not beside this one')
  fi
  keys=$(security find-identity -v -p codesigning 2>/dev/null | grep -E "\"($cert|iPhone Distribution|iOS Distribution): ")
  [[ -n $keys ]]; need $? "no certificate $cert with its key on this Mac"
  look_profile $profile $id yes
  look_profile $extProfile $ext no
}

# One bundle of the package: what stands in its Info.plist, in its signature, and in its privacy manifest.
check_bundle() {   # folder, id, what it is
  local i=$1/Info.plist e=$work/entitlements.plist g n=0
  [[ -f $i ]] || { bad+=("the package has no $3"); return }
  [[ $(pl $i CFBundleIdentifier) == $2 ]]; need $? "the id of the $3 is $(pl $i CFBundleIdentifier), not $2"
  [[ $(pl $i CFBundleVersion) == $number ]]; need $? "the build number of the $3 is $(pl $i CFBundleVersion), not $number"
  [[ $(pl $i CFBundleShortVersionString) == $version ]]; need $? "the version of the $3 is $(pl $i CFBundleShortVersionString), not $version"
  [[ $(pl $i OneSignal_app_groups_key) == $group ]]; need $? "the group in the Info.plist of the $3 is $(pl $i OneSignal_app_groups_key), not $group"
  [[ $(pl $1/PrivacyInfo.xcprivacy NSPrivacyAccessedAPITypes:0:NSPrivacyAccessedAPIType) == NSPrivacy* ]]; need $? "the $3 has no privacy manifest"
  codesign -d --entitlements - --xml $1 > $e 2>/dev/null
  [[ $(pl $e application-identifier) == *.$2 ]]; need $? "the $3 is not signed for $2"
  [[ $(pl $e com.apple.security.application-groups:0) == $group && -z $(pl $e com.apple.security.application-groups:1) ]]; need $? "the signature of the $3 does not have the one group $group"
  [[ $(pl $e get-task-allow) != true ]]; need $? "the $3 is signed for development"
  while (( n < 20 )) && g=$(pl $e keychain-access-groups:$n) && [[ -n $g ]]; do
    [[ $g == *.$2 ]]; need $? "the $3 can open the keychain group $g"
    (( n += 1 ))
  done
}

check() {   # the package
  local app dll word dev=0 page rel wrong=()
  [[ -f $1 ]] || { bad+=('there is no package'); return }
  ditto -x -k $1 $work/ipa || { bad+=('the package cannot be opened'); return }
  app=($work/ipa/Payload/*.app)
  (( $#app == 1 )) || { bad+=('the package does not hold one app'); return }
  app=$app[1]
  number=${number:-$(pl $app/Info.plist CFBundleVersion)}
  check_bundle $app $id app
  check_bundle $app/PlugIns/Spixi-PushService.appex $ext extension
  codesign -d --entitlements - --xml $app > $work/app.plist 2>/dev/null
  [[ $(pl $work/app.plist aps-environment) == production ]]; need $? 'the push of the app is not the one for production'
  [[ $(pl $app/Info.plist CFBundleDisplayName) == 'Spixi Next' ]]; need $? "the name under the icon is $(pl $app/Info.plist CFBundleDisplayName)"
  codesign --verify --deep --strict $app 2>/dev/null; need $? 'the signature is broken'
  fact sdk "$(pl $app/Info.plist DTSDKName)"
  fact exportKey "$(pl $app/Info.plist ITSAppUsesNonExemptEncryption)"   # empty: App Store Connect asks about encryption for each build
  # The code: no developer word, and the word of Spixi Next. The texts of C# are UTF-16: without the zero bytes they read as plain text.
  dll=($app/**/Spixi.dll)
  if (( $#dll )); then
    tr -d '\0' < $dll[1] > $work/dll.txt
    for word in 'ixian:devflash:container' 'window.setFlagsDev' 'DevPage: flag switch failed' 'ixian:devseed'; do grep -aqF $word $work/dll.txt && (( dev += 1 )); done
    fact developerWords $dev
    (( dev == 0 )); need $? "$dev developer words are in the code"
    grep -aqF 'spixi-Spixi-Next-' $work/dll.txt; need $? 'the code is the one of Spixi, not of Spixi Next'
  else
    bad+=('the package has no Spixi.dll')
  fi
  # (No grep -q behind a pipe: it ends at the first hit, and with pipe_fail the program before it then counts as failed.)
  # Apple can refuse a program that names the location or the photo library with no text for the question of iOS (the mail says ITMS-90683).
  for word in CLLocationManager:NSLocationWhenInUseUsageDescription PHPhotoLibrary:NSPhotoLibraryUsageDescription; do
    nm -um $app/$(pl $app/Info.plist CFBundleExecutable) 2>/dev/null | grep -F "_OBJC_CLASS_\$_${word%:*}" > /dev/null && [[ -z $(pl $app/Info.plist ${word#*:}) ]] &&
      note+=" - NOTE: the program names ${word%:*}, and the app has no ${word#*:}: send it, and watch for a mail of Apple with ITMS-90683."
  done
  # `check` can only compare the pages with the folder when the folder is at the commit of the package.
  [[ $step == build || $1 == *-$(git -C $repo rev-parse --short=8 HEAD).ipa ]] || { note+=' - NOTE: the pages were not compared, the folder is at another commit than the package.'; return }
  # Each page of the repo is in the package, byte for byte, but for the one style sheet that a Release build strips.
  for page in $repo/Spixi/Resources/Raw/**/*(.); do
    rel=${page#$repo/Spixi/Resources/Raw/}
    if [[ $rel == html/spixi.tokens.css ]]; then [[ -s $app/$rel ]] || wrong+=($rel); else cmp -s $page $app/$rel || wrong+=($rel); fi
  done
  fact pagesWrong $#wrong
  (( $#wrong == 0 )); need $? "$#wrong pages are not the ones of this folder, the first: ${wrong[1]:-}"
}

build() {
  local was=0 name made code dir
  [[ -f $last ]] && was=$(<$last)
  number=$1
  if [[ -z $number ]]; then if (( was )); then number=$(( was + 1 )); else number=$(prop SpixiNextBuild 1); fi; fi
  [[ $number == [1-9][0-9]# && $#number -le 9 ]] || { bad+=("$number is not a whole number from 1 to 999999999"); return }
  (( number > was )) || { bad+=("the last package had the number $was: give a higher one"); return }
  name=Spixi-Next-$version-$number-$(git -C $repo rev-parse --short=8 HEAD).ipa
  fact build $number
  # Spixi Next has output folders of its own: only these go, so nothing of an older build can come into the package.
  for dir in $repo/Spixi $repo/Spixi-PushService; do
    rm -rf "${dir:?}/bin/Next" "${dir:?}/obj/Next"
  done
  ( cd $repo && dotnet publish Spixi/Spixi.csproj -f net10.0-ios -c Release -p:RuntimeIdentifier=ios-arm64 -p:SpixiStoreRelease=true -p:SpixiNext=true \
      -p:SpixiNextBuild=$number -nodeReuse:false --disable-build-servers ) > $log 2>&1
  code=$?
  fact exit $code
  (( code == 0 )); need $? "the build failed, see ${log:t}: $(grep -m1 -oE 'error( [A-Z]+[0-9]+)? ?: .*' $log | cut -c1-200)"
  (( $#bad )) && return
  for made in $id $ext; do grep -qF "Spixi Next gate: passed - $made, build $number, net10.0-ios." $log; need $? "the log has no line of the gate for $made"; done
  grep -qF 'store-release gate (O-35): passed' $log; need $? 'the log has no line of the store gate'
  (( $#bad )) && return
  made=($repo/Spixi/bin/Next/**/*.ipa)
  (( $#made == 1 )) || { bad+=("the build made $#made packages, not one"); return }
  check $made[1]
  (( $#bad )) && return
  cp $made[1] $out/$name && print $number > $last || { bad+=('the package could not be copied'); return }
  package=$name
}

number=''
package=''
keys=''
case $step in
  look) look; finish 'all is there' ;;
  build) look; (( $#bad )) || build "${2:-}"; finish "$package (in $out)" ;;
  check)
    found=($out/Spixi-Next-*.ipa(om))
    (( $#found )) && version=${${found[1]:t}#Spixi-Next-} && version=${version%%-*}   # the package can be older than the folder
    check "${found[1]:-}"
    finish "${${found[1]:-}:t}, build $number" ;;
esac
