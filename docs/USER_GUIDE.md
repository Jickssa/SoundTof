# User guide

## Start

Open `dist/SoundTof-Standalone.html` in a recent browser. No installation or internet access is required.

## Load an image

Use **Open image**, drag a supported image onto the image area, paste an image from the clipboard, or select **Demo image**.

## Generate

Choose a mode, frequency scale, duration, low/high frequency limits, contrast, gamma, gain and pitch. Press **Generate sound**. Rendering runs locally.

## Listen and export

Use Play/Pause/Stop. **Export WAV** writes stereo 16-bit PCM at 48 kHz. The WAV and playback use the same rendered PCM arrays.

## Analysis

Open the Analysis tab and choose FFT 256, 1024 or 4096. Press **Analyze generated PCM**. Export the resulting spectrogram to PNG or CSV.

## Save a project

**Save project JSON** embeds the source image as a data URL with the current settings. Project import is not yet implemented in this bootstrap build.

## Mobile

The layout adapts to narrow screens. Browser audio may require a user gesture before playback. For local images, use the browser file picker or Android SAF wrapper.