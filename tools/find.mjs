#!/usr/bin/env node
// Finds local businesses that list a website, using OpenStreetMap (free, no key).
//
//   npm run find -- --near "Springfield, IL" --km 8
//   npm run find -- --lat 39.78 --lon -89.65 --km 5
//
// Adds them to leads.json. Chains (anything with a brand tag) and public
// offices are skipped: they have their own web teams.
import { parseArgs, loadLeads, saveLeads, mergeLeads, slugFor, normalizeUrl, USER_AGENT } from './lib.mjs';

const SKIP_AMENITY = new Set(['school', 'townhall', 'library', 'fire_station', 'police', 'post_office', 'hospital', 'courthouse', 'prison', 'university', 'college', 'kindergarten']);

async function geocode(place) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`;
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT } });
  const hits = await res.json();
  if (!hits.length) throw new Error(`Could not find "${place}" on the map.`);
  return { lat: Number(hits[0].lat), lon: Number(hits[0].lon), label: hits[0].display_name };
}

async function overpass(lat, lon, meters) {
  const around = `around:${meters},${lat},${lon}`;
  const query = `[out:json][timeout:90];(nwr(${around})["name"]["website"];nwr(${around})["name"]["contact:website"];);out center tags;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'user-agent': USER_AGENT, 'content-type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query),
  });
  if (!res.ok) throw new Error(`OpenStreetMap search failed: HTTP ${res.status}. Wait a minute and try again.`);
  return (await res.json()).elements;
}

function toLead(el, area) {
  const t = el.tags;
  if (t.brand || t['brand:wikidata'] || SKIP_AMENITY.has(t.amenity) || t.office === 'government') return null;
  const website = t.website || t['contact:website'];
  let slug;
  try { slug = slugFor(website); } catch { return null; }
  // A ".../locations/our-town" page belongs to a chain's head office.
  if (/\/locations?(\/|$)/i.test(new URL(normalizeUrl(website)).pathname)) return null;
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  return {
    slug,
    name: t.name,
    category: t.shop || t.amenity || t.craft || t.office || t.healthcare || t.leisure || t.tourism || 'business',
    website: normalizeUrl(website),
    phone: t.phone || t['contact:phone'] || '',
    address: [street, t['addr:city'], t['addr:state']].filter(Boolean).join(', '),
    area,
    status: 'found',
    source: `openstreetmap ${el.type}/${el.id}`,
  };
}

const args = parseArgs();
const km = Number(args.km ?? 8);
let lat = Number(args.lat), lon = Number(args.lon), area = args.area || args.near || `${lat},${lon}`;
if (args.near) ({ lat, lon } = await geocode(args.near));
if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
  console.error('Tell me where to look: --near "Town, ST" or --lat 00.00 --lon -00.00');
  process.exit(2);
}

const elements = await overpass(lat, lon, Math.round(km * 1000));
const seen = new Set();
const found = elements.map((el) => toLead(el, area)).filter((l) => l && !seen.has(l.slug) && seen.add(l.slug));
const leads = mergeLeads(await loadLeads(), found);
await saveLeads(leads);
console.log(`Found ${found.length} local businesses with websites within ${km} km (${elements.length - found.length} chains, offices or duplicates skipped).`);
console.log(`leads.json now holds ${leads.length}. Next: npm run grade`);
