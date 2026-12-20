// Shared helpers for the website-rescue tools. No dependencies: Node 20+.
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// LEADS_FILE lets you point the tools at another list, for a demo or a second town.
export const LEADS_FILE = process.env.LEADS_FILE ? path.resolve(process.env.LEADS_FILE) : path.join(ROOT, 'leads.json');
export const SITES_DIR = path.join(ROOT, 'sites');
export const USER_AGENT = 'website-rescue-scout/0.1';

// Reads `--name value` and `--flag` style arguments.
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i++; }
    } else out._.push(a);
  }
  return out;
}

export async function loadLeads() {
  if (!existsSync(LEADS_FILE)) return [];
  return JSON.parse(await readFile(LEADS_FILE, 'utf8'));
}

export async function saveLeads(leads) {
  await writeFile(LEADS_FILE, JSON.stringify(leads, null, 2) + '\n');
}

// "https://www.Joes-Diner.com/menu" -> "joes-diner-com"
export function slugFor(url) {
  const host = new URL(normalizeUrl(url)).hostname.replace(/^www\./, '');
  return host.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function normalizeUrl(url) {
  const u = String(url).trim();
  return /^https?:\/\//i.test(u) ? u : `http://${u}`;
}

// Adds or updates leads, keyed by website slug. Existing call notes are kept.
export function mergeLeads(existing, incoming) {
  const bySlug = new Map(existing.map((l) => [l.slug, l]));
  for (const lead of incoming) {
    const old = bySlug.get(lead.slug);
    bySlug.set(lead.slug, old ? { ...lead, ...old, ...pickDefined(lead) } : lead);
  }
  return [...bySlug.values()];
}

function pickDefined(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));
}

export async function fetchText(url, { timeoutMs = 15000 } = {}) {
  const started = Date.now();
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'user-agent': USER_AGENT, accept: 'text/html,*/*' },
  });
  const body = await res.text();
  return { status: res.status, finalUrl: res.url, ms: Date.now() - started, body, headers: res.headers };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
