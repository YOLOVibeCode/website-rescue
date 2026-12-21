#!/usr/bin/env node
// The robot: rebuilds the best leads with the same six prompts you use by hand,
// then sends one "ready to call" message.
//
//   npm run rebuild -- --you Sam                 the best lead scoring 40 or more
//   npm run rebuild -- --you Sam --top 3 --min 30   the best 3 scoring 30 or more
//   npm run rebuild -- --you Sam --area "Justin, TX"   only leads scouted near that town
//   npm run rebuild -- --you Sam --slug joes-diner-com   one business
//   npm run rebuild -- --you Sam --slug joes-diner-com --again   build over a page that is already there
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

const factsFile = (lead) => path.join(SITES_DIR, lead.slug, 'old', 'facts.txt');
const pageFile = (lead) => path.join(SITES_DIR, lead.slug, 'index.html');
const needsFacts = (lead, words) =>
  `needs facts: the old site shows the robot only ${words ?? 'a few'} words. Open it in your browser, `
  + `type the menu or services, hours, phone and address into sites/${lead.slug}/old/facts.txt, then run the same command again.`;

// Which leads to rebuild: the best-scoring ones still waiting, plus any that
// stopped for facts once someone has typed old/facts.txt (those go first).
// A lead that already has a page (built by hand) or a preview online is never
// picked, so the robot cannot write over someone's work.
export function pickLeads(leads, { slug, min = 40, top = 1, area } = {},
  hasFacts = (l) => existsSync(factsFile(l)), hasPage = (l) => existsSync(pageFile(l))) {
  if (slug) return leads.filter((l) => l.slug === slug && !l.doNotCall);
  const waiting = (l) => ['graded', 'found'].includes(l.status) || (l.status === 'needs-facts' && hasFacts(l));
  const inArea = (l) => !area || (l.area || '').trim().toLowerCase() === String(area).trim().toLowerCase();
  return leads
    .filter((l) => !l.doNotCall && !l.previewUrl && !hasPage(l) && l.grade?.score >= min && waiting(l) && inArea(l))
    .sort((a, b) => (b.status === 'needs-facts') - (a.status === 'needs-facts') || b.grade.score - a.grade.score)
    .slice(0, top);
}

async function rebuildOne(lead, you, again = false) {
  const dir = path.join(SITES_DIR, lead.slug);
  if (!existsSync(path.join(dir, 'job.json'))) {
    const town = lead.address?.split(', ').slice(-2).join(', ') || lead.area || '';
    const saved = await saveSite({ url: lead.website, name: lead.name, town, slug: lead.slug });
    if (saved.thin && !existsSync(factsFile(lead))) {
      lead.status = 'needs-facts';
      return needsFacts(lead, saved.words);
    }
  }
  if (lead.status === 'needs-facts' && !existsSync(factsFile(lead))) return needsFacts(lead);
  if (existsSync(pageFile(lead)) && !again) {
    return `already has a page (built by hand or by an earlier run), so the robot left it alone. Add --again to build over it.`;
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
  const picked = pickLeads(leads, { slug: args.slug, min, top: Number(args.top ?? 1), area: args.area });
  if (!picked.length) { console.log(`No leads to rebuild${args.area ? ` in ${args.area}` : ''} (need status "graded" and a score of ${min} or more; a lead that stopped for facts comes back once its old/facts.txt exists). Run npm run find and npm run grade first.`); process.exit(0); }

  console.log(`Rebuilding ${picked.length}: ${picked.map((l) => l.name).join(', ')}`);
  if (args['dry-run']) process.exit(0);

  const ready = [];
  for (const lead of picked) {
    console.log(`\n${lead.name} (${lead.website})`);
    try {
      const result = await rebuildOne(lead, args.you, Boolean(args.again));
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
