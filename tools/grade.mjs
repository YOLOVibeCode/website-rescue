#!/usr/bin/env node
// Grades each lead's website and gives it a "rescue score" from 0 to 100.
// Higher = the site needs more help = a better call to make.
//
//   npm run grade                      grade every lead in leads.json
//   npm run grade -- https://example.com another.com   grade these URLs too
//
// It only reads public pages, like a browser would. Nothing is changed anywhere.
import { parseArgs, loadLeads, saveLeads, mergeLeads, slugFor, normalizeUrl, fetchText, sleep } from './lib.mjs';

const THIS_YEAR = new Date().getFullYear();
const BUILDERS = [
  [/wix\.com|wixstatic/i, 'Wix'],
  [/squarespace/i, 'Squarespace'],
  [/shopify/i, 'Shopify'],
  [/img1\.wsimg\.com|godaddy/i, 'GoDaddy'],
  [/weebly/i, 'Weebly'],
];

// Each check returns a reason (in words an owner understands) and points, or null.
export function gradeHtml(html, { https, ms, phone }) {
  const reasons = [];
  // plain = for the scorecard; say = finishes the sentence "I noticed ..." on the call.
  const add = (points, plain, tech, say) => reasons.push({ points, plain, tech, say });
  const lower = html.toLowerCase();
  // What a visitor can read: no scripts, styles or comments (font licenses carry old years).
  const visible = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, ' ');

  // Order matters: the first reason becomes the opening line of the call script.
  if (!/<meta[^>]+name=["']?viewport/i.test(html)) add(25, 'On a phone the page shows tiny and zoomed out.', 'no viewport meta tag', 'your website is really hard to read on a phone');
  if (!https) add(25, 'Browsers warn visitors that the site is "Not secure".', 'no working HTTPS', 'browsers warn people that your website is "Not secure"');

  const title = (html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').trim();
  if (!title || /^(your business|home|untitled|my site|welcome|index)$/i.test(title)) {
    add(10, `The browser tab says "${title || 'nothing'}" instead of the business name.`, `<title>${title}</title>`, `the tab on your website says "${title || 'nothing'}" instead of your name`);
  }

  const years = [...visible.matchAll(/(?:©|&copy;|copyright)[^<]{0,40}?((?:19|20)\d\d)(?:\s*[-–]\s*((?:19|20)\d\d))?/gi)]
    .flatMap((m) => [m[1], m[2]]).filter(Boolean).map(Number).filter((y) => y <= THIS_YEAR);
  const lastYear = years.length ? Math.max(...years) : null;
  if (lastYear && lastYear <= THIS_YEAR - 4) add(15, `The footer still says ${lastYear}, so it looks abandoned.`, `copyright ${lastYear}`, `your website still says ${lastYear} at the bottom`);
  else if (lastYear && lastYear <= THIS_YEAR - 2) add(8, `The footer says ${lastYear}.`, `copyright ${lastYear}`, `your website still says ${lastYear} at the bottom`);

  const oldTags = [];
  if (/<font[\s>]/i.test(html)) oldTags.push('<font>');
  if (/<marquee/i.test(html)) oldTags.push('<marquee>');
  if (/<center>/i.test(html)) oldTags.push('<center>');
  if (/\.swf["'?]|shockwave-flash/i.test(html)) oldTags.push('Flash');
  if (/<frameset|<frame\s/i.test(html)) oldTags.push('frames');
  if ((lower.match(/<table[^>]+(width|bgcolor|cellpadding)=/g) || []).length >= 3) oldTags.push('table layout');
  if (oldTags.length) add(Math.min(20, oldTags.length * 10), 'It is built with web parts from the early 2000s.', oldTags.join(', '), 'your website looks like it was built a long time ago');

  const jq = html.match(/jquery[.-]?(1\.\d+(?:\.\d+)?)/i);
  if (jq) add(5, 'It runs old code that slows it down.', `jQuery ${jq[1]}`, 'your website runs some old code that slows it down');

  const gen = html.match(/<meta[^>]+name=["']?generator["']?[^>]+content=["']([^"']+)/i)?.[1] || '';
  const oldWp = gen.match(/WordPress\s+([1-4])\./i);
  if (/frontpage|dreamweaver|iweb|publisher|joomla! 1\./i.test(gen) || oldWp) add(10, 'It was made with a tool that is no longer kept up to date.', gen, 'your website was made with a tool that is not kept up to date anymore');

  if (phone && !/href=["']tel:/i.test(html)) add(5, 'Customers cannot tap the phone number to call.', 'no tel: link', 'people can\'t tap the phone number on your website to call you');
  if (ms > 4000) add(5, `The home page took ${(ms / 1000).toFixed(1)} seconds to load.`, `${ms} ms`, 'your website takes a while to load');

  const builder = BUILDERS.find(([re]) => re.test(html))?.[1] || null;
  const score = Math.min(100, reasons.reduce((s, r) => s + r.points, 0));
  return { score, reasons, builder, lastYear };
}

// A social page or an ordering page is not a website the business owns. These are great leads.
const NOT_A_WEBSITE = /(^|\.)(facebook\.com|instagram\.com|linktr\.ee|square\.site|cloveronline\.com|business\.site|yelp\.com|google\.com)$/i;

async function gradeSite(website, phone) {
  const url = normalizeUrl(website);
  const host = new URL(url).hostname;
  if (NOT_A_WEBSITE.test(host)) {
    return {
      score: 60,
      reasons: [{ points: 60, plain: 'They have no website of their own, only a social or ordering page.', tech: host, say: 'when people look you up, there is no website of your own, just an ordering or social page' }],
      builder: null, lastYear: null, finalUrl: url, checkedAt: new Date().toISOString(),
    };
  }
  let https = false;
  try {
    const r = await fetchText(`https://${host}/`, { timeoutMs: 10000 });
    https = r.status < 400 && r.finalUrl.startsWith('https://');
  } catch { /* no https */ }
  try {
    const page = await fetchText(https ? `https://${host}/` : url);
    if (page.status >= 400) return { score: null, unreachable: `HTTP ${page.status}`, checkedAt: new Date().toISOString() };
    if (/domain (is )?for sale|parked free|this domain may be for sale|buy this domain/i.test(page.body)) {
      return { score: null, unreachable: 'parked domain', checkedAt: new Date().toISOString() };
    }
    return { ...gradeHtml(page.body, { https, ms: page.ms, phone }), finalUrl: page.finalUrl, ms: page.ms, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { score: null, unreachable: e.name === 'TimeoutError' ? 'timed out' : 'could not connect', checkedAt: new Date().toISOString() };
  }
}

// Run in small batches so we are polite to small web hosts.
async function inBatches(items, size, fn) {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(fn));
    await sleep(300);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs();
  let leads = await loadLeads();
  const extra = args._.map((u) => ({ slug: slugFor(u), name: new URL(normalizeUrl(u)).hostname, website: normalizeUrl(u), phone: '', status: 'found', source: 'manual' }));
  leads = mergeLeads(leads, extra);
  const todo = leads.filter((l) => args.all || args._.length === 0 || extra.some((e) => e.slug === l.slug));
  console.log(`Grading ${todo.length} websites...`);
  await inBatches(todo, 4, async (lead) => {
    lead.grade = await gradeSite(lead.website, lead.phone);
    if (lead.status === 'found') lead.status = 'graded';
  });
  await saveLeads(leads);

  const rows = todo.filter((l) => l.grade.score !== null).sort((a, b) => b.grade.score - a.grade.score);
  for (const l of rows) {
    console.log(`${String(l.grade.score).padStart(3)}  ${l.name.slice(0, 34).padEnd(34)}  ${l.website}`);
    for (const r of l.grade.reasons) console.log(`       - ${r.plain} (${r.tech})`);
  }
  const down = todo.filter((l) => l.grade.score === null);
  if (down.length) console.log(`\n${down.length} could not be graded: ${down.map((l) => `${l.name} (${l.grade.unreachable})`).join('; ')}`);
  console.log('\nScores of 40 and up are worth a rebuild. Next: pick one, then npm run save -- <url>');
}
