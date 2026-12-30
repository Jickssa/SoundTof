# Scientific and technical notes

## Spatial image sonification

A common sonification convention maps horizontal image position to time, vertical position to pitch, and brightness to amplitude. This produces a deterministic representation, not a reconstruction of an image's original sound (which is generally undefined).

## Frequency scales

- Linear: equal vertical intervals correspond to equal frequency increments.
- Logarithmic: equal vertical intervals correspond to equal frequency ratios.
- Mel: uses the conventional perceptual frequency conversion.
- Bark: this implementation uses a numerical inverse of a common approximate Bark-rate function; it is an approximation, not a calibrated auditory filterbank.

## Windowed Fourier analysis

The optional STFT applies a Hann window and computes magnitude bins from the rendered left channel. FFT sizes 256, 1024 and 4096 change time/frequency resolution. Only one selected size is analyzed at a time; the analysis is not multiresolution and does not change the PCM.

## Musical mode

The quantized-luminance mode maps pixel-derived energy to five amplitude levels. It does not quantize pitch to a pentatonic scale and is not a reproduction of EyeMusic or its color/timbre mapping.

The vertical pitch-centroid mode reduces each image column to one tone whose pitch is the brightness-weighted mean of the mapped vertical frequencies. This is distinct from spectral fusion, which renders a bank of row-derived partials.

## Spatial audio

The current binaural demonstration uses simplified delay and level cues. It does not use a measured HRTF dataset, individualized ear geometry, head tracking or room simulation.

## Reproducibility

The rendering parameters and original image data can be exported to a project JSON file. WAV output is stereo 16-bit PCM at 48 kHz. The renderer is deterministic for fixed browser implementation, input image and settings, although Canvas image decoding/color-management may vary slightly by browser.

## Not a medical device

SoundTof is experimental creative/research software. It is not designed, validated or certified for diagnosis, assistive medical use or safety-critical navigation.