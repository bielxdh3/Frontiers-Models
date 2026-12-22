// Decodes 16-bit greyscale PNG off the main thread. Browsers squeeze such images to 8 bits, which ruins relief.
self.onmessage = async (e: MessageEvent<{ id: number; url: string }>) => {
  const { id, url } = e.data;
  try {
    const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf), parts: Uint8Array[] = [];
    let p = 8, w = 0, h = 0;
    while (p < buf.byteLength) {
      const n = dv.getUint32(p), type = String.fromCharCode(dv.getUint8(p + 4), dv.getUint8(p + 5), dv.getUint8(p + 6), dv.getUint8(p + 7));
      if (type === 'IHDR') { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); }
      if (type === 'IDAT') parts.push(new Uint8Array(buf, p + 8, n));
      p += 12 + n;
    }
    const raw = new Uint8Array(await new Response(new Blob(parts as BlobPart[]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const stride = w * 2, out = new Uint8Array(stride * h);
    let q = 0;
    for (let y = 0; y < h; y++) {
      const f = raw[q++], o = y * stride, up = o - stride;
      for (let x = 0; x < stride; x++) {
        const a = x >= 2 ? out[o + x - 2] : 0, b = y ? out[up + x] : 0, v = raw[q++];
        if (f === 0) out[o + x] = v;
        else if (f === 1) out[o + x] = v + a;
        else if (f === 2) out[o + x] = v + b;
        else if (f === 3) out[o + x] = v + ((a + b) >> 1);
        else { const c = x >= 2 && y ? out[up + x - 2] : 0, t = a + b - c, pa = Math.abs(t - a), pb = Math.abs(t - b), pc = Math.abs(t - c); out[o + x] = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      }
    }
    // big-endian samples -> native, padded rows for the GPU copy
    const u = new Uint16Array(w * h);
    for (let i = 0; i < u.length; i++) u[i] = (out[i * 2] << 8) | out[i * 2 + 1];
    (self as unknown as Worker).postMessage({ id, w, h, data: u }, [u.buffer]);
  } catch (err) { (self as unknown as Worker).postMessage({ id, error: String(err) }); }
};
