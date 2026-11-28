import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

async function luminanceAudit(name) {
  const { data, info } = await sharp(fileURLToPath(new URL(`../verification/${name}.png`, import.meta.url))).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let clipped = 0, black = 0, upperRightSum = 0, upperRightPixels = 0;
  for (let pixel = 0; pixel < info.width * info.height; pixel++) {
    const i = pixel * 3, r = data[i], g = data[i + 1], b = data[i + 2];
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (r > 245 && g > 245 && b > 245) clipped++;
    if (luminance < 12) black++;
    const x = pixel % info.width, y = Math.floor(pixel / info.width);
    if (x >= info.width * 0.75 && y < info.height * 0.35) { upperRightSum += luminance; upperRightPixels++; }
  }
  const pixels = info.width * info.height;
  return { clipped: clipped / pixels, black: black / pixels, upperRightMean: upperRightSum / upperRightPixels };
}

test('sweep capture audit rejects flat frames and accepts real image detail', async () => {
  const { auditCapture } = await import('../verification/sweep.mjs');
  assert.equal(typeof auditCapture, 'function');
  const flat = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#000000' } }).png().toBuffer();
  await assert.rejects(() => auditCapture(flat, 'flat-test'), /flat render/);
  const pixels = Buffer.alloc(16 * 16 * 3);
  for (let i = 0; i < pixels.length; i++) pixels[i] = i % 256;
  const detailed = await sharp(pixels, { raw: { width: 16, height: 16, channels: 3 } }).png().toBuffer();
  const audit = await auditCapture(detailed, 'detail-test');
  assert.ok(audit.entropy > 0.01);
});

test('sweep capture retries transient flat output but rejects persistent flat renders', async () => {
  const { captureAudited } = await import('../verification/sweep.mjs');
  assert.equal(typeof captureAudited, 'function');
  const flat = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#000000' } }).png().toBuffer();
  const pixels = Buffer.alloc(16 * 16 * 3);
  for (let i = 0; i < pixels.length; i++) pixels[i] = i % 256;
  const detailed = await sharp(pixels, { raw: { width: 16, height: 16, channels: 3 } }).png().toBuffer();
  let attempts = 0;
  const recovered = await captureAudited(async () => ++attempts === 1 ? flat : detailed, 'transient-test');
  assert.equal(recovered.attempts, 2); assert.equal(recovered.input, detailed);
  attempts = 0;
  await assert.rejects(() => captureAudited(async () => { attempts++; return flat; }, 'persistent-test'), /flat render/);
  assert.equal(attempts, 3);
});

test('sweep chunk recovery retries context loss only and preserves other failures', async () => {
  const { withContextLossRetry } = await import('../verification/sweep.mjs');
  assert.equal(typeof withContextLossRetry, 'function');
  let attempts = 0, retries = 0;
  const result = await withContextLossRetry(async () => {
    if (++attempts === 1) { const error = new Error('lost'); error.code = 'WEBGL_CONTEXT_LOST'; throw error; }
    return 'recovered';
  }, () => { retries++; });
  assert.equal(result, 'recovered'); assert.equal(attempts, 2); assert.equal(retries, 1);
  attempts = 0;
  await assert.rejects(() => withContextLossRetry(async () => { attempts++; throw new Error('assertion'); }), /assertion/);
  assert.equal(attempts, 1);
});

test('S13 Night coast retains highlight detail instead of a blown white bloom field', async () => {
  const audit = await luminanceAudit('s13-night-coast');
  assert.ok(audit.clipped <= 0.01, `${(audit.clipped * 100).toFixed(2)}% of pixels are clipped white`);
});

test('S7 bridge structure remains readable instead of collapsing into near-black regions', async () => {
  const audit = await luminanceAudit('s7-ponte-ou-tunel');
  assert.ok(audit.black <= 0.15, `${(audit.black * 100).toFixed(2)}% of pixels are near black`);
});

test('S6 pure-sky background retains cloud detail instead of clipping large white regions', async () => {
  const audit = await luminanceAudit('s6-bosque-luz');
  assert.ok(audit.clipped <= 0.01, `${(audit.clipped * 100).toFixed(2)}% of pixels are clipped white`);
});

test('S13 Night horizon stays moonlit rather than becoming a daylight-bright field', async () => {
  const audit = await luminanceAudit('s13-night-coast');
  assert.ok(audit.upperRightMean <= 110, `upper-right Night sky mean is ${audit.upperRightMean.toFixed(2)}/255`);
});

test('S1 chase capture is upright with the bright sky above the road', async () => {
  const image = sharp(fileURLToPath(new URL('../verification/s1-reta-orla.png', import.meta.url))).removeAlpha();
  const { width, height } = await image.metadata();
  const regionMean = async top => {
    const { data, info } = await image.clone().extract({ left: 0, top, width, height: Math.floor(height * 0.35) }).raw().toBuffer({ resolveWithObject: true });
    let sum = 0;
    for (let i = 0; i < data.length; i += info.channels) sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    return sum / (info.width * info.height);
  };
  const upper = await regionMean(0), lower = await regionMean(Math.floor(height * 0.65));
  assert.ok(upper > lower + 20, `capture appears inverted: upper mean ${upper.toFixed(2)}, lower mean ${lower.toFixed(2)}`);
});
