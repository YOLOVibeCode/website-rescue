#!/usr/bin/env node
// Saves a copy of an old website so Claude can read it without going online.
//
//   npm run save -- https://old-site.com --name "Joe's Diner" --town "Springfield, IL"
//   npm run save -- http://localhost:4322 --name "Rosa's Lawn & Garden" --town "Maple Creek, TX" --slug rosas-lawn-garden
//
// Makes sites/<slug>/ with:
//   old/      the home page and up to 7 more pages from its menu, with scripts and styles removed
//   images/   up to 20 of its pictures, and index.txt listing where each came from and its alt text
//   job.json  the business name, town and web address, used to fill in the prompts
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, loadLeads, slugFor, normalizeUrl, fetchText, SITES_DIR, USER_AGENT } from './lib.mjs';

const MAX_PAGES = 8;
const MAX_IMAGES = 20;
const MAX_IMAGE_BYTES = 3_000_000;

export function cleanHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '<svg/>')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s{2,}/g, ' ');
}

export function wordCount(html) {
  return cleanHtml(html).replace(/<[^>]+>/g, ' ').split(/\s+/).filter((w) => /[a-z]/i.test(w)).length;
}

function sameSiteLinks(html, base) {
  const host = new URL(base).hostname;
  const links = new Set();
  for (const m of html.matchAll(/<a\s[^>]*href=["']([^"'#]+)/gi)) {
    try {
      const u = new URL(m[1], base);
      if (u.hostname === host && /^https?:$/.test(u.protocol) && !/\.(pdf|jpe?g|png|gif|zip|docx?)$/i.test(u.pathname)) {
        u.hash = '';
        links.add(u.href);
      }
    } catch { /* bad link */ }
  }
  return [...links];
}

function imageRefs(html, base) {
  const refs = [];
  const push = (src, alt = '') => { try { refs.push({ url: new URL(src, base).href, alt }); } catch { /* skip */ } };
  for (const m of html.matchAll(/<img\s[^>]*>/gi)) {
    const tag = m[0];
    const src = tag.match(/\s(?:data-src|src)=["']([^"']+)/i)?.[1];
    const alt = tag.match(/\salt=["']([^"']*)/i)?.[1] || '';
    if (src && !src.startsWith('data:')) push(src, alt);
  }
  const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i)?.[1];
  if (og) push(og, 'social share image');
  return refs.filter((r, i) => refs.findIndex((x) => x.url === r.url) === i);
}

async function download(url, file) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': USER_AGENT } });
  const type = res.headers.get('content-type') || '';
  if (!res.ok || !type.startsWith('image/')) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_IMAGE_BYTES || buf.length < 2000) return null; // skip huge files and tiny icons
  const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp', 'image/svg+xml': '.svg' }[type.split(';')[0]] || '.img';
  await writeFile(file + ext, buf);
  return path.basename(file + ext);
}

export async function saveSite({ url, name, town, slug }) {
  url = normalizeUrl(url);
  slug = slug || slugFor(url);
  const dir = path.join(SITES_DIR, slug);
  await mkdir(path.join(dir, 'old'), { recursive: true });
  await mkdir(path.join(dir, 'images'), { recursive: true });

  const home = await fetchText(url);
  if (home.status >= 400) throw new Error(`The site answered HTTP ${home.status}. Check the address in a browser.`);
  const pages = [{ url: home.finalUrl, html: home.body }];
  // "/" and "/index.html" are the same page.
  const same = (a, b) => a.replace(/\/(index\.html?)?$/i, '') === b.replace(/\/(index\.html?)?$/i, '');
  for (const link of sameSiteLinks(home.body, home.finalUrl)) {
    if (pages.length >= MAX_PAGES) break;
    if (pages.some((p) => same(p.url, link))) continue;
    try {
      const p = await fetchText(link, { timeoutMs: 10000 });
      if (p.status < 400 && /html/i.test(p.headers.get('content-type') || '') && !pages.some((x) => same(x.url, p.finalUrl))) pages.push({ url: p.finalUrl, html: p.body });
    } catch { /* skip pages that fail */ }
  }

  let words = 0;
  const allImages = [];
  for (const [i, p] of pages.entries()) {
    const pageName = new URL(p.url).pathname.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'home';
    await writeFile(path.join(dir, 'old', `${String(i + 1).padStart(2, '0')}-${pageName}.html`), `<!-- saved from ${p.url} -->\n${cleanHtml(p.html)}`);
    words += wordCount(p.html);
    allImages.push(...imageRefs(p.html, p.url));
  }

  const index = [];
  let n = 0;
  for (const img of allImages) {
    if (n >= MAX_IMAGES) break;
    if (index.some((x) => x.url === img.url)) continue;
    const base = path.basename(new URL(img.url).pathname).replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'image';
    try {
      const saved = await download(img.url, path.join(dir, 'images', `${String(n + 1).padStart(2, '0')}-${base}`));
      if (saved) { index.push({ file: saved, url: img.url, alt: img.alt }); n++; }
    } catch { /* skip images that fail */ }
  }
  await writeFile(path.join(dir, 'images', 'index.txt'),
    index.map((x) => `${x.file}\t${x.alt || '(no alt text)'}\t${x.url}`).join('\n') + '\n');
  await writeFile(path.join(dir, 'job.json'), JSON.stringify({ business: name, town, url, slug, savedAt: new Date().toISOString() }, null, 2) + '\n');

  return { slug, dir, pages: pages.length, images: index.length, words, thin: words < 150 };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs();
  const url = args._[0];
  if (!url) { console.error('Usage: npm run save -- <web address> --name "Business Name" --town "Town, ST"'); process.exit(2); }
  const lead = (await loadLeads()).find((l) => l.slug === slugFor(url));
  const name = args.name || lead?.name || new URL(normalizeUrl(url)).hostname;
  const town = args.town || lead?.address?.split(', ').slice(-2).join(', ') || lead?.area || '';
  const r = await saveSite({ url, name, town, slug: args.slug });
  console.log(`Saved ${r.pages} pages and ${r.images} pictures to sites/${r.slug}/`);
  if (r.thin) {
    console.log(`\nWarning: only ${r.words} words of text came through. This site builds itself with JavaScript,`);
    console.log('so open it in your browser and type the menu, hours, phone and address into');
    console.log(`sites/${r.slug}/old/facts.txt before you start the prompts.`);
  }
  console.log(`\nNext:\n  cd sites/${r.slug}\n  claude\nThen paste the prompts from prompts/, one at a time.`);
}
