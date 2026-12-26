# Tuner

**[Open Tuner](https://peterkuo.github.io/tuner/)** · [Standalone HTML](https://peterkuo.github.io/tuner/offline.html) · [Browse all apps](https://peterkuo.github.io/webApps/)

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. The new version takes effect on the next launch. Clearing site data removes the installed copy. Save the offline HTML first to keep this version. Saved files never update themselves.

A chromatic tuner for iPhone, iPad, Android phones and tablets, and desktop browsers. It recognizes one note at a time, including sharps, without an instrument menu.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/tuner/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Tune by ear or by eye

1. Tap **Start tuning** and allow microphone access. Play or sing a single steady note. Mute other strings.
2. Check the note and octave first. The tuner shows the nearest note in twelve-tone equal temperament. It cannot tell which note you intended.
3. If the needle points left, raise the pitch. If it points right, lower it. Green in the center means the displayed error is within ±3 cents. A hundred cents is one semitone.

The idle display shows the A4 reference. Adjust it with − and + from 415 to 466 Hz in 1 Hz steps (hold to repeat, double-click the readout to reset to 440 Hz). The default is 440 Hz. Tap the speaker to stop listening and play A4 for five seconds. Tap again to stop. Check volume, silent mode and audio output if you hear nothing.

The detector looks for pitches from 30 to 1400 Hz. Background noise, chords, strong overtones and low-frequency filtering by the microphone can cause missed notes or octave errors. Move closer to the instrument or try the reference tone.

## Privacy and offline use

Audio is analyzed locally and never saved or sent. Stopping, switching apps or locking the screen releases the microphone. Return to the page and start again. A browser that supports microphone access and a secure context such as HTTPS or localhost are required for live tuning.

- On **iPhone and iPad**, open the site in Safari and choose Share → Add to Home Screen → Add.
- On **Android phones and tablets**, use the Chrome menu and choose Install or Add to Home screen. Follow the prompts.
- Open the installed app once online so it can cache its files. Offline availability depends on the browser keeping that cache.
- With the page focused, use **Ctrl+S**, **⌘S** or **? → Download offline HTML**. Open the saved `tuner.html` alone in a browser. It includes the tuner, tone, translations and MIT license. Download a new copy for updates. Some local file viewers block JavaScript or microphone access. Use the HTTPS site or a local preview in that case.

The globe offers 18 languages. Automatic uses the browser’s first preferred language and falls back to English. A query such as `?lang=ja` overrides the saved language for that visit. Only language and A4 calibration are saved as preferences.  [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs visitor IP addresses for security.

## Local development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/offline.mjs
node --test tools/verify.mjs tools/pitch.test.mjs
node tools/preview.mjs 4187
```

Open [the local preview](http://127.0.0.1:4187/). Rebuild and commit `offline.html` after changes to the app, version or license. To regenerate the original home screen icons, run `node tools/icons.mjs`. Use a new preview port for a fresh service worker cache.

For an optional comparison with recorded instruments, use FFmpeg and a separate local sample directory. See [measurements and fixture selection](docs/MEASUREMENTS.md) before running `node tools/recordings.mjs ../tuner-samples`. The app and the automated tests work without these files.

GitHub Pages serves the root of `main` in [peterkuo/tuner](https://github.com/peterkuo/tuner). After release authorization and confirmation of the GitHub destination, run `node tools/publish.mjs` on a clean main branch with the correct origin. Verify the Pages deployment separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Sources and rights](docs/RIGHTS.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
