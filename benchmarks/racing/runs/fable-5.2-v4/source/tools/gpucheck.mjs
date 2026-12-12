import { chromium } from 'playwright';
for (const opt of [{ headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }, { headless: true, channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-webgpu'] }]) {
  try {
    const b = await chromium.launch(opt); const p = await b.newPage();
    const r = await p.evaluate(() => { const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); if (!gl) return 'no webgl2'; const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL) + ' | maxAniso ' + gl.getParameter(gl.getExtension('EXT_texture_filter_anisotropic').MAX_TEXTURE_MAX_ANISOTROPY_EXT) + ' | ' + navigator.userAgent; });
    console.log(JSON.stringify(opt.channel || 'shell'), r); await b.close();
  } catch (e) { console.log('fail', opt.channel, e.message.split('\n')[0]); }
}
