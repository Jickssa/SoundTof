# Final technical audit

## Scope and corrected findings

Reviewed the standalone HTML, Android manifest/activity/Gradle configuration, build and verification scripts, tests, workflows, and user/scientific/build documentation.

- Playback volume previously updated an unconnected gain node; stereo width was unused. Both now affect playback/rendered PCM. Repeated playback reuses its `AudioBuffer`, replacing or clearing an image stops old playback, and pitch-shifted partials are capped below Nyquist.
- The vertical-centroid and spatial-sweep choices now have distinct rendering behavior. RGB weighting uses all three channels; the five-level mode and single-size, left-channel STFT are labeled and documented accurately.
- CSV output is assembled in bounded chunks and stops at 64 MiB rather than constructing an unbounded string.
- Android WebView requests and navigation are restricted to its local HTTPS asset origin. SAF import releases temporary persisted grants, sends aligned Base64 chunks without a second full encoded copy, and keeps the 32 MiB guard.
- Android export is written to a private temporary file, bounded to 64 MiB and copied to the SAF destination as a stream. Export state is synchronized, and a pending document-picker export can be recovered after Activity recreation. The image/PCM workspace is still not restored after process death.
- Added a manually triggered release APK workflow. Signing inputs are GitHub Actions secrets only; missing signing inputs fail release builds, with no debug-signing fallback.
- Scientific and distribution documentation now distinguishes approximate binaural ITD/ILD cues from individualized HRTFs and explicitly disclaims unimplemented Oboe, HPSS, and pretrained-MLP functionality.

## Automated checks

- `npm run build`: passed; HTML/Android structural checks and seven production-DSP tests passed, including vertical-scan normalization and a decoded PCM WAV header/sample check.
- Browser smoke test: image load, render, STFT, alternate mapping, and cancellation during a long render passed; no external network requests were observed.
- `gradle assembleDebug` (from `android/`): not run; the environment has no `gradle` executable. Android SDK tools and an emulator are also unavailable.
- Signed release build: not run; it requires repository-owner-provided signing secrets and a genuine keystore.

## Remaining release gates

- Test Android API 26–35 on emulators/devices, including SAF byte integrity, activity/process interruption, orientation, audio focus, headphones/speakers, large imports, and memory use. No physical-device or emulator test is claimed.
- Confirm resolved Gradle dependency versions and generate third-party notices before distribution; dependency resolution could not be run locally without Gradle.
- The in-memory image/PCM session is lost when Android kills the process. Native audio focus and native Oboe DSP are not implemented.
- Automated FFT/parameter tests do not establish perceptual quality or cross-browser compatibility. The binaural model remains a simplified non-individualized cue model.
