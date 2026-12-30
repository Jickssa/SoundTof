import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const html = fs.readFileSync(path.resolve('dist/SoundTof-Standalone.html'), 'utf8');

function productionFunction(name) {
  const start = html.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Expected production function ${name} in the standalone app`);
  const open = html.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < html.length; index++) {
    if (html[index] === '{') depth++;
    if (html[index] === '}' && --depth === 0) return html.slice(start, index + 1);
  }
  assert.fail(`Unclosed production function ${name}`);
}

const dsp = vm.runInNewContext(`(() => {
  const SR = 48000;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const state = {};
  ${productionFunction('freqMap')}
  ${productionFunction('pitchFrequency')}
  ${productionFunction('stereoWidthChannel')}
  ${productionFunction('scanNormalizationRows')}
  ${productionFunction('fftRadix2')}
  return { freqMap, pitchFrequency, stereoWidthChannel, scanNormalizationRows, fftRadix2 };
})()`);

test('production frequency mapping scales stay finite, bounded and monotonic', () => {
  for (const scale of ['linear', 'mel', 'bark', 'log']) {
    for (const low of [0, 100]) {
      let previous = Infinity;
      for (let y = 0; y < 100; y++) {
        const frequency = dsp.freqMap(y, 100, { fmin: low, fmax: 8000, scale });
        const min = scale === 'log' ? Math.max(1, low) : low;
        assert.ok(Number.isFinite(frequency));
        assert.ok(frequency >= min && frequency <= 8000);
        assert.ok(frequency <= previous + 1e-6, `${scale} is monotonic`);
        previous = frequency;
      }
    }
  }
});

test('production pitch shift follows semitones and stays below Nyquist', () => {
  for (let semitones = -24; semitones <= 24; semitones++) {
    const frequency = dsp.pitchFrequency(440, semitones);
    assert.ok(Math.abs(frequency - 440 * 2 ** (semitones / 12)) < 1e-9);
  }
  assert.equal(dsp.pitchFrequency(18000, 24), 48000 * 0.49);
});

test('production stereo width controls side energy without changing the mid', () => {
  const left = 0.2, right = 0.6;
  const mid = (left + right) / 2;
  const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12);
  closeTo(dsp.stereoWidthChannel(left, right, 1, 0), left);
  closeTo(dsp.stereoWidthChannel(left, right, 1, 1), right);
  closeTo(dsp.stereoWidthChannel(left, right, 0, 0), mid);
  closeTo(dsp.stereoWidthChannel(left, right, 0, 1), mid);
  closeTo(dsp.stereoWidthChannel(left, right, 2, 0), 0);
  closeTo(dsp.stereoWidthChannel(left, right, 2, 1), 0.8);
});

test('vertical pitch centroid is not attenuated by the spectral-bank row count', () => {
  const rows = 96, sample = 0.4;
  assert.equal(dsp.scanNormalizationRows('vertical', rows), 1);
  assert.equal(dsp.scanNormalizationRows('spectral', rows), rows);
  assert.equal(sample / dsp.scanNormalizationRows('vertical', rows), sample);
});

test('production radix-2 FFT places a sinusoid in its expected bin', () => {
  const size = 256, bin = 8;
  const real = new Float64Array(size);
  const imaginary = new Float64Array(size);
  for (let i = 0; i < size; i++) real[i] = Math.sin(2 * Math.PI * bin * i / size);
  dsp.fftRadix2(real, imaginary);
  assert.ok(Math.abs(Math.hypot(real[bin], imaginary[bin]) - size / 2) < 1e-8);
  assert.ok(Math.hypot(real[bin - 1], imaginary[bin - 1]) < 1e-8);
});

test('stereo 16-bit WAV header arithmetic stays consistent', () => {
  const frames = 48000, channels = 2, bits = 16, blockAlign = channels * bits / 8;
  const dataBytes = frames * blockAlign;
  assert.equal(blockAlign, 4);
  assert.equal(48000 * blockAlign, 192000);
  assert.equal(44 + dataBytes, 192044);
});

test('production WAV encoder writes a valid stereo PCM header and samples', async () => {
  const wav = vm.runInNewContext(`(() => {
    const SR = 48000;
    const pcmL = Float32Array.from([-1, 0.5]);
    const pcmR = Float32Array.from([1, -0.5]);
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    let exported;
    const download = (blob, name) => { exported = { blob, name }; };
    ${productionFunction('wav')}
    return { wav, getExport: () => exported };
  })()`, { Blob, ArrayBuffer, DataView });
  wav.wav();
  const { blob, name } = wav.getExport();
  assert.equal(name, 'soundtof-render.wav');
  assert.equal(blob.type, 'audio/wav');
  const bytes = new DataView(await blob.arrayBuffer());
  assert.equal(bytes.getUint32(4, true), 44);
  assert.equal(bytes.getUint16(22, true), 2);
  assert.equal(bytes.getUint32(24, true), 48000);
  assert.equal(bytes.getUint32(40, true), 8);
  assert.equal(bytes.getInt16(44, true), -32768);
  assert.equal(bytes.getInt16(46, true), 32767);
  assert.equal(bytes.getInt16(48, true), 16383);
  assert.equal(bytes.getInt16(50, true), -16384);
});
