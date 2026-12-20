#!/usr/bin/env node
// Serves the made-up practice business, Rosa's Lawn & Garden, at http://localhost:4322
// so you can rebuild it before you try a real one.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const DIR = path.join(ROOT, 'practice-site');
const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(DIR, rel));
  if (!file.startsWith(DIR + path.sep) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(4322, '127.0.0.1', () => {
  console.log("Rosa's Lawn & Garden (practice site): http://localhost:4322");
  console.log('In another Terminal window:');
  console.log(`  npm run save -- http://localhost:4322 --name "Rosa's Lawn & Garden" --town "Maple Creek, TX" --slug rosas-lawn-garden`);
});
