# Architecture

## Current branch baseline

The current release branch starts with a single-file browser app in `dist/SoundTof-Standalone.html`. This is intentional: it can run directly from local disk, without a package manager, server, CDN or account.

### Main data path

1. File API loads an image.
2. Canvas downsamples it to a sonification grid.
3. The selected mapping converts pixel features into oscillator amplitudes and frequencies.
4. A deterministic offline rendering loop produces left/right Float32 PCM arrays.
5. The same PCM arrays feed waveform display, Web Audio playback and WAV export.
6. Optional STFT analysis reads the rendered PCM and creates spectrogram/CSV/PNG outputs.

### Mapping model

The common image scan maps X → time, Y → frequency and luminance → amplitude. The vertical pitch-centroid mode reduces each column to one brightness-weighted tone; spectral fusion renders a bank of partials; RGB-weighted luminance uses all color channels; contour mode emphasizes vertical edges; spatial sweep adds left-to-right pan; and quantized luminance uses five amplitude levels. Frequency geometry can be linear, logarithmic, Mel or an approximate Bark conversion. Pitch-shifted partials are capped below Nyquist.

### Stereo and binaural caveat

Stereo pan and orbit use simple channel weighting. The binaural option uses a deliberately simplified interaural time/level cue, not measured individualized HRTF convolution.

### Scientific boundaries

The initial repository bootstrap is not the previous multi-workspace Ω7.1 package. It does not claim to include its MLP anchor trainer, full HPSS implementation, federation of legacy editors or native Oboe DSP engine. Those features should only be merged when their actual source files are available and their tests can run in this repository.

## Android architecture

The Android module is a thin native WebView wrapper around the offline standalone asset, served by AndroidX WebViewAssetLoader on a local HTTPS origin. Navigation and intercepted resources are restricted to that HTTPS asset origin; file and content access are disabled. SAF provides user-mediated file selection, with a 32 MiB import guard, while export is transferred through bounded Base64 chunks with a 64 MiB limit. The web app remains the source of truth for the audio pipeline. This bootstrap Android wrapper is not a native Oboe implementation.

The Activity handles orientation configuration changes but does not persist the in-memory image/PCM workspace if Android terminates the process. Android owns the native integration boundary; future Oboe DSP, audio-focus policy and native lifecycle persistence belong in a separate Kotlin/JNI/C++ module rather than being represented as existing functionality.