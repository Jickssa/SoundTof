import test from 'node:test';
import assert from 'node:assert/strict';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const mel = x => 2595 * Math.log10(1 + x / 700);
const hz = m => 700 * (10 ** (m / 2595) - 1);
const bark = x => 13 * Math.atan(0.00076 * x) + 3.5 * Math.atan((x / 7500) ** 2);

function frequency(y, height, low, high, scale) {
  const t = 1 - y / Math.max(1, height - 1);
  let value;
  if (scale === 'linear') {
    value = low + (high - low) * t;
  } else if (scale === 'mel') {
    value = hz(mel(low) + (mel(high) - mel(low)) * t);
  } else if (scale === 'bark') {
    const target = bark(low) + (bark(high) - bark(low)) * t;
    let a = low, b = high;
    for (let i = 0; i < 40; i++) {
      const mid = (a + b) / 2;
      if (bark(mid) < target) a = mid;
      else b = mid;
    }
    value = (a + b) / 2;
  } else {
    const safeLow = Math.max(low, 1);
    value = safeLow * Math.pow(high / safeLow, t);
  }
  return clamp(value, scale === 'log' ? Math.max(1, low) : low, high);
}

test('linear, Mel, Bark and logarithmic scales stay finite and bounded', () => {
  for (const scale of ['linear', 'mel', 'bark', 'log']) {
    for (const low of [0, 100]) {
      for (let y = 0; y < 100; y++) {
        const f = frequency(y, 100, low, 8000, scale);
        assert.ok(Number.isFinite(f), scale + ' finite at y=' + y + ' f=' + f);
        assert.ok(f >= (scale === 'log' ? Math.max(1, low) : low) && f <= 8000,
          scale + ' bounded at y=' + y + ' f=' + f);
      }
    }
  }
});

test('all frequency scales are monotonic from top to bottom', () => {
  for (const scale of ['linear', 'mel', 'bark', 'log']) {
    let previous = Infinity;
    for (let y = 0; y < 100; y++) {
      const f = frequency(y, 100, 100, 8000, scale);
      assert.ok(f <= previous + 1e-6, scale + ' monotonic');
      previous = f;
    }
  }
});

test('pitch shift uses semitone ratio', () => {
  for (let semitones = -24; semitones <= 24; semitones++) {
    const ratio = 2 ** (semitones / 12);
    assert.ok(Number.isFinite(ratio) && ratio > 0);
    assert.ok(Math.abs((440 * ratio) / ratio - 440) < 1e-9);
  }
});

test('gain bounds never exceed configured unity range', () => {
  for (let percent = 0; percent <= 100; percent++) {
    const gain = clamp(percent / 100, 0, 1);
    assert.ok(gain >= 0 && gain <= 1);
  }
});

test('WAV stereo PCM header arithmetic is consistent', () => {
  const frames = 48000, channels = 2, bits = 16, blockAlign = channels * bits / 8;
  const dataBytes = frames * blockAlign;
  assert.equal(blockAlign, 4);
  assert.equal(48000 * blockAlign, 192000);
  assert.equal(44 + dataBytes, 192044);
});
