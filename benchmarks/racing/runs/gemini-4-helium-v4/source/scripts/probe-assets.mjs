async function safeFetchJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'costa-aurelia-asset-fetcher/1.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (i === 2) throw e;
      await new Promise(res => setTimeout(res, 600 * (i + 1)));
    }
  }
}

async function safeFetchText(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return await r.text();
}

async function probeACG() {
  console.log('=== ambientCG Foliage/Atlas ===');
  const ids = [
    'PineNeedles001', 'LeafSet005', 'LeafSet019', 'LeafSet022', 'LeafSet024',
    'LeafSet026', 'LeafSet027', 'LeafSet029', 'LeafSet030',
    'Foliage001', 'Foliage002', 'Foliage003', 'Foliage005', 'Foliage006',
    'Foliage007', 'Foliage008', 'Rubber004', 'Road007', 'Asphalt031', 'Asphalt033'
  ];
  const d = await safeFetchJson('https://ambientcg.com/api/v2/full_json?id=' + ids.join(',') + '&include=downloadData,tagData&limit=30');
  for (const a of (d.foundAssets || [])) {
    const dls = (a.downloadFolders?.default?.downloadFilecategories?.Downloads?.downloads || [])
      .filter(x => /1K-PNG|2K-PNG|1K-JPG|2K-JPG/.test(x.attribute))
      .map(x => `${x.attribute}(${Math.round(x.size/1024)}KB)`);
    console.log(`${a.assetId} | ${a.dataType} | ${(a.tags||[]).slice(0,10).join(',')} | ${dls.join(' ')}`);
  }
}

async function probeOGA() {
  console.log('\n=== OpenGameArt Audio Search ===');
  const queries = [
    'racing car engine loop',
    'car engine loop',
    'tire screech',
    'ocean waves loop',
    'birds forest loop',
    'car crash impact',
    'countdown beep',
    'whoosh nitro boost',
  ];
  for (const q of queries) {
    try {
      const url = 'https://opengameart.org/art-search-advanced?keys=' + encodeURIComponent(q) + '&field_art_type_tid[]=13&field_art_licenses_tid[]=4&sort_by=count&sort_order=DESC';
      const html = await safeFetchText(url);
      const matches = [...html.matchAll(/<a href="(\/content\/[^"]+)">([^<]+)<\/a>/g)]
        .filter(m => !m[1].includes('faq') && m[2].length > 3 && !/submit|forum|search/i.test(m[1]))
        .slice(0, 6);
      console.log(`[${q}]:`, matches.map(m => `${m[2].trim()} -> ${m[1]}`).join(' | '));
    } catch (e) {
      console.log(`[${q}] ERR:`, e.message);
    }
  }
  console.log('\n=== Direct OGA pages ===');
  const pages = [
    '/content/racing-car-engine-sound-loops',
    '/content/car-engine-loop-96khz-4s',
    '/content/wind1',
    '/content/crickets-ambient-noise-loopable',
  ];
  for (const p of pages) {
    try {
      const html = await safeFetchText('https://opengameart.org' + p);
      const lic = html.match(/CC0/i) ? 'CC0' : 'OTHER';
      const files = [...new Set([...html.matchAll(/href="(https:\/\/opengameart\.org\/sites\/default\/files\/[^"]+\.(?:wav|ogg|mp3|flac|zip))"/gi)].map(m => m[1]))];
      console.log(p, '|', lic, '|', files);
    } catch (e) {
      console.log(p, 'ERR', e.message);
    }
  }
}

async function probePolyHaven() {
  console.log('\n=== Poly Haven Picks ===');
  const hdris = ['belfast_sunset_puresky', 'qwantani_sunset_puresky', 'venice_sunset', 'rogland_moonlit_night', 'qwantani_night_puresky', 'rogland_clear_night'];
  for (const id of hdris) {
    try {
      const f = await safeFetchJson('https://api.polyhaven.com/files/' + id);
      const h2 = f?.hdri?.['2k']?.hdr;
      console.log('HDRI', id, h2 ? `${Math.round(h2.size/1024)}KB ${h2.url}` : 'NO 2k hdr');
    } catch (e) { console.log('HDRI', id, 'ERR', e.message); }
  }
  const texs = [
    'asphalt_02', 'asphalt_04', 'coast_sand_01', 'coast_sand_02', 'cliff_side', 'rock_face',
    'painted_plaster_wall', 'blue_plaster_weathered', 'damaged_plaster', 'clay_plaster',
    'stone_wall_04', 'byzantine_stone_wall', 'clay_roof_tiles_02', 'clay_roof_tiles_03',
    'cobblestone_02', 'cobblestone_floor_001', 'bark_brown_01', 'bark_brown_02',
    'brown_planks_04', 'aerial_grass_rock', 'forest_leaves_02', 'red_sandstone_pavement',
    'rock_boulder_dry', 'rock_07', 'mud_forest', 'pine_bark'
  ];
  const all = await safeFetchJson('https://api.polyhaven.com/assets?t=textures');
  for (const id of texs) {
    if (!all[id]) continue;
    try {
      const f = await safeFetchJson('https://api.polyhaven.com/files/' + id);
      const hasD = !!f.Diffuse?.['1k']?.jpg;
      const hasN = !!(f.nor_gl?.['1k']?.jpg);
      const hasR = !!(f.Rough?.['1k']?.jpg);
      const hasAO = !!(f.AO?.['1k']?.jpg);
      const has2k = !!f.Diffuse?.['2k']?.jpg;
      console.log('TEX', id, `D:${hasD} N:${hasN} R:${hasR} AO:${hasAO} 2K:${has2k}`);
    } catch (e) { console.log('TEX', id, 'ERR', e.message); }
  }
}

await probeACG();
await probeOGA();
await probePolyHaven();
