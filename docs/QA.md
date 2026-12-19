# QA report — repository bootstrap

## Automated checks

The workflow runs:
- Node inline-script syntax validation for the standalone HTML;
- structural checks for local/offline operation, file input, Web Audio, WAV/STFT/export entry points;
- unit tests for frequency mapping monotonicity/bounds, semitone ratios, gain bounds and stereo WAV header arithmetic;
- Android Gradle debug build.

## Scope and limitations

These checks verify structure and core arithmetic. They do not prove perceptual quality, browser compatibility across every device, correct audio hardware behavior, or Android device compatibility. The HTML has not yet been subjected to a full cross-browser visual/accessibility campaign in this repository.

The repository bootstrap does not reproduce prior Ω7.1 claims. In particular, MLP anchor training, HPSS, legacy-workspace federation and native Oboe rendering are not present in this initial GitHub implementation.

## Required manual checks

See `ANDROID_BUILD.md` for the device checklist. On desktop, test Chrome, Firefox and Safari separately; verify clipboard permission behavior, large images, long render durations and WAV import in an independent audio editor.