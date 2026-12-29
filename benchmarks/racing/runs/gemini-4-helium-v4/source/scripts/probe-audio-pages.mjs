const pages = [
  '/content/racing-car-engine-sound-loops',
  '/content/car-sound-effects-pack-low-quality',
  '/content/supertuxkart-sound-effects',
  '/content/beach-ocean-waves',
  '/content/water-waves',
  '/content/ambient-bird-sounds',
  '/content/bird-chirping-sounds',
  '/content/crash-collision',
  '/content/scrapes',
  '/content/wind-whoosh-loop',
  '/content/race-start-countdown',
  '/content/steamboat-engine-sound',
  '/content/underwater-or-space-engine-rumble',
];

for (const p of pages) {
  try {
    const html = await fetch('https://opengameart.org' + p, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then(r => r.text());
    const cc0 = /publicdomain\/zero|license_cc0|CC0/i.test(html);
    const files = [...new Set([...html.matchAll(/href="(https:\/\/opengameart\.org\/sites\/default\/files\/[^"]+\.(?:wav|ogg|mp3|flac|zip|7z))"/gi)].map(m => m[1]))];
    console.log(`${p} | CC0=${cc0} | ${files.length} files:`, files.slice(0, 12));
  } catch (e) {
    console.log(p, 'ERR', e.message);
  }
}
