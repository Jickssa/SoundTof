# QA report — repository bootstrap

## Automated checks

The workflow runs:
- Node inline-script syntax validation for the standalone HTML;
- structural checks for local/offline operation, file input, Web Audio, WAV/STFT/export entry points;
- tests against the production frequency mapping, pitch cap, mid/side width transform and radix-2 FFT;
- Android Gradle debug build.

## Scope and limitations

These checks do not prove perceptual quality, browser compatibility across every device, correct audio hardware behavior, Android lifecycle behavior, SAF byte-for-byte transfers, or Android device compatibility. No physical device or emulator was available during the audit. Android API 26–35 behavior still needs device/emulator coverage.

The repository bootstrap does not reproduce prior Ω7.1 claims. In particular, MLP anchor training, HPSS, legacy-workspace federation and native Oboe rendering are not present in this initial GitHub implementation. The Android Activity does not restore image/PCM state after process death, and native audio-focus handling has not been implemented.

During the final audit, a browser smoke test with a generated PNG verified image load, a 1-second render, FFT/STFT analysis, a second mapping render, and cancellation by clearing during an in-progress 60-second render. The cancelled render did not overwrite the cleared UI. Network inspection showed no external requests. This browser check is not an Android device test.

## Required manual checks

See `ANDROID_BUILD.md` for the device checklist. On desktop, test Chrome, Firefox and Safari separately; verify clipboard permission behavior, large images, long render durations and WAV import in an independent audio editor.