import { readFile, readdir, stat } from 'node:fs/promises';
import { join, resolve, extname } from 'node:path';
import { createHash } from 'node:crypto';
const root = resolve('public');
const errors=[];
const headers=await readFile(join(root,'_headers'),'utf8');
const seenTitles = new Set();
const canonicalPages = { 'index.html': '/', 'support.html': '/support', 'privacy.html': '/privacy', 'press.html': '/press' };
for(const filename of (await readdir(root)).filter(name=>name.endsWith('.html'))){
  const html=await readFile(join(root,filename),'utf8');
  for(const [,ref] of html.matchAll(/(?:src|href|poster)="([^"#?]+)(?:[?#][^"]*)?"/g)){
    if(/^(?:https?:|mailto:|data:)/.test(ref))continue;
    const path=join(root,ref.startsWith('/')?ref.slice(1):ref);
    try{await stat(path);}catch{
      try{if(extname(path))throw new Error();await stat(`${path}.html`);}catch{errors.push(`${filename}: missing ${ref}`);}
    }
  }
  if(!html.includes('name="viewport"'))errors.push(`${filename}: missing viewport`);
  if(!html.includes('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"'))errors.push(`${filename}: missing Apple touch icon`);
  if(/<style| style=/.test(html))errors.push(`${filename}: inline CSS conflicts with CSP`);
  for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=/.test(attributes)) continue;
    if (!/\btype="application\/ld\+json"/.test(attributes)) {
      errors.push(`${filename}: executable inline script`); continue;
    }
    try {
      const schema = JSON.parse(body);
      if (schema['@context'] !== 'https://schema.org') errors.push(`${filename}: unknown schema context`);
      const nodes = schema['@graph'] || [schema];
      const game = nodes.find(node => node['@type'] === 'VideoGame');
      if (game?.downloadUrl !== 'https://apps.apple.com/app/little-mowments/id6825610405') errors.push(`${filename}: incorrect App Store download URL`);
      if (game?.softwareVersion !== '1.5') errors.push(`${filename}: released version must be 1.5`);
      if (!nodes.some(node => node['@type'] === 'WebSite' && node.url === 'https://littlemowments.com/' && node.name === 'Little Mowments')) errors.push(`${filename}: missing site identity`);
      if (nodes.some(node => node.aggregateRating || node.review || node.offers)) errors.push(`${filename}: Do not invent ratings, reviews or purchase offers`);
    } catch { errors.push(`${filename}: invalid JSON-LD`); }
    const hash = createHash('sha256').update(body).digest('base64');
    if (!headers.includes(`'sha256-${hash}'`)) errors.push(`${filename}: JSON-LD CSP hash is stale`);
  }
  if (canonicalPages[filename]) {
    if (!html.includes('name="apple-itunes-app" content="app-id=6825610405"')) errors.push(`${filename}: missing official Smart App Banner`);
    if (/coming soon|free at launch/i.test(html)) errors.push(`${filename}: stale prerelease copy`);
    if (/four (?:houses|homes)|eight (?:yards|lawns)|golden hour|new afternoon/i.test(html)) errors.push(`${filename}: stale 1.0 copy`);
    if (filename !== 'press.html' && (!html.includes('Regrow grass') || !/only the (?:current yard|yard you are in)/.test(html))) errors.push(`${filename}: current-yard regrowth explanation missing`);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    if (!title || seenTitles.has(title)) errors.push(`${filename}: missing or duplicate title`);
    seenTitles.add(title);
    if (!html.includes(`rel="canonical" href="https://littlemowments.com${canonicalPages[filename]}"`)) errors.push(`${filename}: incorrect canonical URL`);
    if (!/<meta name="description" content="[^"]+">/.test(html)) errors.push(`${filename}: missing description`);
    if ((html.match(/<h1\b/g) || []).length !== 1) errors.push(`${filename}: needs one primary heading`);
    if (!html.includes('content="index, follow, max-image-preview:large"')) errors.push(`${filename}: preview indexing policy missing`);
    for (const marker of ['property="og:site_name"', 'name="twitter:title"', 'name="twitter:image"']) if (!html.includes(marker)) errors.push(`${filename}: missing ${marker}`);
  }
  if(/russwonsley@|971[- ]349|sk-or-v1|CLOUDFLARE_API_TOKEN/i.test(html))errors.push(`${filename}: nonpublic data`);
}
const js=await readFile(join(root,'site.js'),'utf8');
for(const [,name] of js.matchAll(/image:\s*'([^']+)'/g))try{await stat(join(root,'assets',name));}catch{errors.push(`missing interaction image ${name}`);}
const home=await readFile(join(root,'index.html'),'utf8');
const download = home.match(/<section\b[^>]*aria-labelledby="closing-title"[^>]*>[\s\S]*?<\/section>/)?.[0] || '';
for (const text of ['Take the mower for a spin.', 'Fourteen lawns', 'id6825610405?pt=129299158&amp;ct=little-mowments-website&amp;mt=8', 'assets/yard-classic.webp']) {
  if (!download.includes(text)) errors.push('Download section is missing ' + text);
}
const yardIds=[...home.matchAll(/data-yard="([^"]+)"/g)].map(match=>match[1]);
const moodIds=[...home.matchAll(/data-mood="([^"]+)"/g)].map(match=>match[1]);
if(JSON.stringify(yardIds)!==JSON.stringify(['classic','orchard','cottage','pumpkin','fernwood','creekside','supper','lamplight']))errors.push('Homepage must offer seven included houses and optional Lamplight Bend');
if(JSON.stringify(moodIds)!==JSON.stringify(['afternoon','sunset','moonlight']))errors.push('Homepage must preview the three released moods');
let assetBytes=0;for(const name of await readdir(join(root,'assets')))assetBytes+=(await stat(join(root,'assets',name))).size;
// Retain 1.0 media for cached pages. This is a bundle cap, not initial transfer:
// only one clip loads, images below the hero are lazy, and selectors load on demand.
const sample = await stat(join(root, 'assets', 'spring-showers-preview.mp3'));
if (sample.size > 512 * 1024) errors.push('Soundtrack sample exceeds 512 KiB');
if (!home.includes('<audio controls preload="none"')) errors.push('Soundtrack must load on demand');
for (const name of ['little-mowments-press-kit.zip','orchard-loop-1080p.mp4']) {
  if ((await stat(join(root, 'press-assets', name))).size >= 25 * 1024 * 1024) errors.push(name + ' exceeds the per-file deployment limit');
}
if(assetBytes>10*1024*1024)errors.push(`assets exceed 10MiB including retained media: ${assetBytes}`);
for(const clip of ['hero-mowing.mp4','hero-1-1.mp4','hero-1-5.mp4'])if((await stat(join(root,'assets',clip))).size>4*1024*1024)errors.push(`${clip} exceeds the bounded 4MiB byte-range handler`);
if((await stat(join(root,'assets','hero-1-5.mp4'))).size>1.6*1024*1024)errors.push('Current hero exceeds its 1.6MiB download budget');
const icon=await readFile(join(root,'apple-touch-icon.png'));
if(icon.toString('hex',0,8)!=='89504e470d0a1a0a'||icon.readUInt32BE(16)!==180||icon.readUInt32BE(20)!==180)errors.push('Apple icon must be a 180x180 PNG');
const favicon=await readFile(join(root,'favicon.ico'));
if(favicon.toString('hex',0,4)!=='00000100')errors.push('favicon.ico must be an ICO file');
const sitemap=await readFile(join(root,'sitemap.xml'),'utf8');
for (const path of Object.values(canonicalPages)) if (!sitemap.includes(`<loc>https://littlemowments.com${path}</loc>`)) errors.push(`Missing sitemap page: ${path}`);
if(sitemap.includes('.html'))errors.push('Sitemap must list canonical extensionless pages');
for(const page of ['support','privacy']){
  const html=await readFile(join(root,`${page}.html`),'utf8');
  for(const marker of ['property="og:image"','property="og:description"','name="twitter:card"'])if(!html.includes(marker))errors.push(`${page}: missing ${marker}`);
}
if(headers.includes("'unsafe-inline'")) errors.push('Do not weaken CSP for metadata');
if(!headers.includes('https://little-mowments.russwonsley.workers.dev/*\n  X-Robots-Tag: noindex')) errors.push('Alternate host must not be indexed');
if(!headers.includes("media-src 'self'"))errors.push('Missing local video CSP');
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else{console.log(`PASS: links/assets, CSP, public-data scan, icons, canonical sitemap, structured data and search previews. Assets: ${(assetBytes/1024/1024).toFixed(2)} MiB including video.`);}
