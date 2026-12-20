#!/usr/bin/env node
// The robot: rebuilds the best leads with the same six prompts you use by hand,
// then sends one "ready to call" message.
//
//   npm run rebuild -- --you Sam                 the top 3 leads scoring 40 or more
//   npm run rebuild -- --you Sam --top 5 --min 30
//   npm run rebuild -- --you Sam --slug joes-diner-com   one business
//   npm run rebuild -- --you Sam --dry-run       show what it would do
//
// Needs Claude Code installed and signed in (the `claude` command).
// Claude only gets to read and write files inside each site's folder:
// no shell, no internet. The old site was already saved by `save`.
import { spawn } from 'node:child_process';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, loadLeads, saveLeads, ROOT, SITES_DIR } from './lib.mjs';
import { saveSite } from './save.mjs';
import { notify } from './notify.mjs';

const CLAUDE = process.env.CLAUDE_BIN || 'claude';
const PROMPTS_DIR = path.join(ROOT, 'prompts');

export function fillPrompt(text, job) {
  return text
    .replaceAll('{{BUSINESS}}', job.business)
    .replaceAll('{{TOWN}}', job.town || 'their town')
    .replaceAll('{{URL}}', job.url)
    .replaceAll('{{YOUR_NAME}}', job.you);
}

function runClaude(prompt, cwd, log) {
  return new Promise((resolve, reject) => {
    const child = spawn(CLAUDE, [
      '-p', prompt,
      '--allowedTools', 'Read', 'Write', 'Edit', 'Glob', 'Grep',
      '--disallowedTools', 'Bash', 'WebFetch', 'WebSearch',
      '--permission-mode', 'acceptEdits',
    ], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('error', (e) => reject(new Error(`Could not start "${CLAUDE}". Is Claude Code installed? (${e.message})`)));
    child.on('close', async (code) => {
      await writeFile(log, `\n\n===== ${new Date().toISOString()} =====\n${prompt}\n----- answer -----\n${out}`, { flag: 'a' });
      code === 0 ? resolve(out) : reject(new Error(`Claude stopped with code ${code}. See ${path.relative(ROOT, log)}`));
    });
  });
}

// The checks a preview must pass before anyone calls about it.
export function checkPreview(html, lead) {
  const problems = [];
  if (!/name=["']robots["'][^>]*noindex/i.test(html)) problems.push('missing the noindex tag');
  if (!/Preview made by/i.test(html)) problems.push('missing the preview banner');
  if (lead.phone && !/href=["']tel:/i.test(html)) problems.push('phone number is not tappable');
  if (!/name=["']viewport/i.test(html)) problems.push('missing the phone viewport tag');
  return problems;
}

async function rebuildOne(lead, you) {
  const dir = path.join(SITES_DIR, lead.slug);
  if (!existsSync(path.join(dir, 'job.json'))) {
    const town = lead.address?.split(', ').slice(-2).join(', ') || lead.area || '';
    const saved = await saveSite({ url: lead.website, name: lead.name, town, slug: lead.slug });
    if (saved.thin && !existsSync(path.join(dir, 'old', 'facts.txt'))) {
      lead.status = 'needs-facts';
      return `needs facts: only ${saved.words} words came through. Type them into sites/${lead.slug}/old/facts.txt and run again.`;
    }
  }
  const job = { ...JSON.parse(await readFile(path.join(dir, 'job.json'), 'utf8')), you };
  const log = path.join(dir, 'rebuild.log');
  const prompts = (await readdir(PROMPTS_DIR)).filter((f) => /^\d\d-.*\.md$/.test(f)).sort();
  for (const file of prompts) {
    process.stdout.write(`   ${file} ... `);
    await runClaude(fillPrompt(await readFile(path.join(PROMPTS_DIR, file), 'utf8'), job), dir, log);
    console.log('done');
  }
  const indexFile = path.join(dir, 'index.html');
  if (!existsSync(indexFile)) { lead.status = 'build-failed'; return 'no index.html was made'; }
  const problems = checkPreview(await readFile(indexFile, 'utf8'), lead);
  if (problems.length) { lead.status = 'build-failed'; return `preview failed checks: ${problems.join(', ')}`; }
  lead.status = 'ready';
  lead.builtAt = new Date().toISOString();
  return 'ready';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs();
  if (!args.you) { console.error('Tell me whose name goes on the preview banner: --you Sam'); process.exit(2); }
  const leads = await loadLeads();
  const min = Number(args.min ?? 40);
  const picked = args.slug
    ? leads.filter((l) => l.slug === args.slug && !l.doNotCall)
    : leads
      .filter((l) => l.grade?.score >= min && !l.doNotCall && ['graded', 'found'].includes(l.status))
      .sort((a, b) => b.grade.score - a.grade.score)
      .slice(0, Number(args.top ?? 3));
  if (!picked.length) { console.log(`No leads to rebuild (need status "graded" and a score of ${min} or more). Run npm run find and npm run grade first.`); process.exit(0); }

  console.log(`Rebuilding ${picked.length}: ${picked.map((l) => l.name).join(', ')}`);
  if (args['dry-run']) process.exit(0);

  const ready = [];
  for (const lead of picked) {
    console.log(`\n${lead.name} (${lead.website})`);
    try {
      const result = await rebuildOne(lead, args.you);
      console.log(`   -> ${result}`);
      if (result === 'ready') ready.push(lead.name);
    } catch (e) {
      lead.status = 'build-failed';
      console.log(`   -> failed: ${e.message}`);
    }
    await saveLeads(leads); // save after each one, so a crash loses nothing
  }

  if (ready.length) {
    await notify(`${ready.length} new website preview${ready.length > 1 ? 's are' : ' is'} ready for a parent to check: ${ready.join(', ')}. After the previews go online, open the call board.`);
  }
}
