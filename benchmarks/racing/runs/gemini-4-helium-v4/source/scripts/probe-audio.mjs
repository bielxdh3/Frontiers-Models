async function search(q) {
  const url = 'https://opengameart.org/art-search-advanced?keys=' + encodeURIComponent(q) + '&field_art_type_tid[]=13&field_art_licenses_tid[]=4&sort_by=count&sort_order=DESC';
  const html = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then(r => r.text());
  const titles = [...html.matchAll(/<a href="(\/content\/[^"]+)">([^<]+)<\/a>/g)]
    .filter(m => !/faq|forum|submit|art-search|comment|user/i.test(m[1]) && m[2].trim().length > 2)
    .slice(0, 6);
  const seen = new Set();
  const out = [];
  for (const t of titles) {
    if (seen.has(t[1])) continue;
    seen.add(t[1]);
    out.push(`${t[2].trim()} => ${t[1]}`);
  }
  console.log(`[${q}]: ${out.join(' | ')}`);
}

for (const q of ['engine', 'motor', 'car', 'tire', 'skid', 'ocean', 'wave', 'birds', 'bell', 'crash', 'whoosh', 'countdown', 'scrape', 'gravel']) {
  await search(q);
}
