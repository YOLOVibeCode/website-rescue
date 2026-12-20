#!/usr/bin/env node
// Serves the call board and the local previews.
//
//   npm run board            http://localhost:4321 on this computer only
//   npm run board -- --lan   also reachable from phones on the same Wi-Fi
//
// The board reads leads.json and writes each call result back into it.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { networkInterfaces } from 'node:os';
import { parseArgs, loadLeads, saveLeads, ROOT } from './lib.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const OUTCOMES = new Set(['no-answer', 'voicemail', 'call-back', 'interested', 'sold', 'not-interested', 'do-not-call']);
const STATUS_FOR = { sold: 'sold', 'not-interested': 'closed', 'do-not-call': 'do-not-call', interested: 'interested', 'call-back': 'call-back' };

const args = parseArgs();
const host = args.lan ? '0.0.0.0' : '127.0.0.1';
const port = Number(args.port || 4321);

async function body(req) {
  let data = '';
  for await (const chunk of req) { data += chunk; if (data.length > 20000) throw new Error('too big'); }
  return JSON.parse(data || '{}');
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'GET' && url.pathname === '/leads.json') {
      res.writeHead(200, { 'content-type': TYPES['.json'], 'cache-control': 'no-store' });
      return res.end(JSON.stringify(await loadLeads()));
    }
    if (req.method === 'POST' && url.pathname === '/api/call') {
      const { slug, outcome, note = '', followUp = '' } = await body(req);
      if (!OUTCOMES.has(outcome)) { res.writeHead(400); return res.end('unknown outcome'); }
      const leads = await loadLeads();
      const lead = leads.find((l) => l.slug === slug);
      if (!lead) { res.writeHead(404); return res.end('no such lead'); }
      lead.calls = [...(lead.calls || []), { at: new Date().toISOString(), outcome, note: String(note).slice(0, 2000), followUp }];
      if (STATUS_FOR[outcome]) lead.status = STATUS_FOR[outcome];
      if (outcome === 'do-not-call') lead.doNotCall = true;
      lead.followUp = followUp || (outcome === 'call-back' ? lead.followUp : '');
      await saveLeads(leads);
      res.writeHead(200, { 'content-type': TYPES['.json'] });
      return res.end(JSON.stringify(lead));
    }
    if (req.method === 'POST' && url.pathname === '/api/preview') {
      const { slug, previewUrl } = await body(req);
      const leads = await loadLeads();
      const lead = leads.find((l) => l.slug === slug);
      if (!lead || (previewUrl && !/^https:\/\//.test(previewUrl))) { res.writeHead(400); return res.end('bad request'); }
      lead.previewUrl = previewUrl;
      await saveLeads(leads);
      res.writeHead(200, { 'content-type': TYPES['.json'] });
      return res.end(JSON.stringify(lead));
    }
    // Static files: the board, the templates, and the local previews under sites/.
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/call-board/index.html';
    const file = path.normalize(path.join(ROOT, rel));
    const allowed = ['call-board', 'sites', 'templates', 'practice-site'].some((d) => file.startsWith(path.join(ROOT, d) + path.sep));
    if (!allowed || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch (e) {
    res.writeHead(500); res.end('error');
  }
});

server.listen(port, host, () => {
  console.log(`Call board: http://localhost:${port}`);
  if (args.lan) {
    const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
    for (const ip of ips) console.log(`On a phone on the same Wi-Fi: http://${ip}:${port}`);
  }
  console.log('Press Ctrl+C to stop.');
});
