# User guide

## Start

Open `dist/SoundTof-Standalone.html` in a recent browser. The standalone app runs locally and does not require a server or runtime network access.

## Load an image

Use **Open image**, drag an image onto the image area, paste an image from the clipboard where supported, or select **Demo image**. On Android, the native host opens the system document picker.

## Generate audio

Choose a mapping mode and frequency scale. Adjust duration, low/high frequency limits, contrast, gamma, synthesis gain and pitch. Press **Generate sound**. Rendering runs locally in the browser.

## Listen and navigate

Use Play, Pause, Resume and Stop. Click or tap the image timeline to seek. Playback volume is independent of synthesis gain.

## Export audio

**Export WAV** writes stereo 16-bit PCM at 48 kHz. Playback and WAV export use the same rendered PCM buffers. In the Android app, the system document picker asks where to save the file.

## Analyze

Open the Analysis tab, choose FFT 256, 1024 or 4096, and press **Analyze generated PCM**. The app computes a Hann-windowed STFT using a radix-2 FFT. Export the resulting spectrogram to PNG or CSV.

## Save and restore a project

**Save project JSON** embeds the source image as PNG data with the current settings. Use **Open project** to restore the image and settings. The restored project must be rendered again to recreate its PCM audio.

## Mobile limitations

Browser audio may require a user gesture. Large images and long renders consume memory and CPU; the Android host limits image imports to 32 MiB and exports to 64 MiB. The Android build is a WebView host, not a native Oboe engine.
