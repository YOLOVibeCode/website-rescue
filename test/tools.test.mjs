import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { gradeHtml } from '../tools/grade.mjs';
import { cleanHtml, wordCount } from '../tools/save.mjs';
import { fillPrompt, checkPreview, pickLeads } from '../tools/rebuild.mjs';
import { slugFor, mergeLeads } from '../tools/lib.mjs';

const practice = await readFile(new URL('../practice-site/index.html', import.meta.url), 'utf8');

test('the practice site scores 100 and every reason has call wording', () => {
  const g = gradeHtml(practice, { https: false, ms: 200, phone: '(940) 555-0142' });
  assert.equal(g.score, 100);
  assert.equal(g.lastYear, 2009);
  for (const r of g.reasons) assert.ok(r.say, `no call wording for ${r.tech}`);
});

test('a modern page scores 0', () => {
  const html = '<html><head><title>Joe\'s Diner | Springfield</title><meta name="viewport" content="width=device-width"></head><body><a href="tel:+15550100">Call</a><footer>© ' + new Date().getFullYear() + ' Joe\'s Diner</footer></body></html>';
  assert.equal(gradeHtml(html, { https: true, ms: 300, phone: '555-0100' }).score, 0);
});

test('years inside scripts, styles and comments are ignored', () => {
  const html = '<title>Shop</title><meta name="viewport" content="x"><style>/* Copyright 2011 Font Authors */</style><script>// copyright 2012</script><!-- © 2010 --><p>© ' + new Date().getFullYear() + ' Shop</p>';
  assert.equal(gradeHtml(html, { https: true, ms: 100 }).lastYear, new Date().getFullYear());
});

test('a placeholder title is flagged', () => {
  const g = gradeHtml('<title>Your Business</title><meta name="viewport" content="x">', { https: true, ms: 100 });
  assert.equal(g.score, 10);
});

test('cleanHtml drops scripts and styles but keeps the words', () => {
  const html = '<script>var x = "secret menu";</script><style>p{}</style><p>Weekly mowing $45</p>';
  assert.equal(cleanHtml(html).includes('secret menu'), false);
  assert.ok(cleanHtml(html).includes('Weekly mowing $45'));
  assert.equal(wordCount(html), 2);
});

test('every placeholder in every prompt gets filled', async () => {
  const job = { business: "Rosa's Lawn & Garden", town: 'Maple Creek, TX', url: 'http://localhost:4322', you: 'Sam' };
  const dir = new URL('../prompts/', import.meta.url);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md'));
  assert.equal(files.length, 6);
  for (const f of files) {
    const filled = fillPrompt(await readFile(new URL(f, dir), 'utf8'), job);
    assert.doesNotMatch(filled, /\{\{/, `${f} still has a placeholder`);
  }
});

test('a preview without the banner or noindex fails the checks', () => {
  const lead = { phone: '555-0100' };
  assert.deepEqual(checkPreview('<meta name="viewport" content="x"><meta name="robots" content="noindex"><p>Preview made by Sam</p><a href="tel:5550100">Call</a>', lead), []);
  const problems = checkPreview('<meta name="viewport" content="x"><p>Hi</p>', lead);
  assert.ok(problems.includes('missing the noindex tag'));
  assert.ok(problems.includes('missing the preview banner'));
  assert.ok(problems.includes('phone number is not tappable'));
});

test('slugs and merging keep call notes', () => {
  assert.equal(slugFor('https://www.Joes-Diner.com/menu'), 'joes-diner-com');
  const merged = mergeLeads([{ slug: 'a', name: 'A', calls: [{ outcome: 'voicemail' }] }], [{ slug: 'a', name: 'A', phone: '555' }]);
  assert.equal(merged[0].calls.length, 1);
  assert.equal(merged[0].phone, '555');
});

test('exercise 3 shows every prompt word for word', async () => {
  const ex = await readFile(new URL('../exercises/03-rebuild-it.md', import.meta.url), 'utf8');
  const dir = new URL('../prompts/', import.meta.url);
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.md'))) {
    assert.ok(ex.includes((await readFile(new URL(f, dir), 'utf8')).trimEnd()), `exercise 3 is out of date for ${f}`);
  }
});

test('the call script opens with the phone problem when there is one', () => {
  const g = gradeHtml(practice, { https: false, ms: 200 });
  assert.match(g.reasons[0].say, /phone/);
});

test('the robot takes one lead at a time and comes back for typed facts', () => {
  const lead = (slug, score, status, extra = {}) => ({ slug, status, grade: { score }, ...extra });
  const leads = [
    lead('thin-truck', 60, 'needs-facts'),
    lead('grill', 60, 'graded'),
    lead('plumber', 45, 'graded'),
    lead('asked-us-not-to', 90, 'graded', { doNotCall: true }),
    lead('chain', 60, 'skipped'),
    lead('done', 80, 'ready'),
    lead('low', 20, 'graded'),
  ];
  const noFacts = () => false;
  assert.deepEqual(pickLeads(leads, {}, noFacts).map((l) => l.slug), ['grill']);
  assert.deepEqual(pickLeads(leads, { top: 5 }, noFacts).map((l) => l.slug), ['grill', 'plumber']);
  const typed = (l) => l.slug === 'thin-truck';
  assert.deepEqual(pickLeads(leads, {}, typed).map((l) => l.slug), ['thin-truck']);
  assert.deepEqual(pickLeads(leads, { slug: 'asked-us-not-to' }, noFacts), []);
});

test('the robot never picks a site that already has a page or a preview online', () => {
  const lead = (slug, score, extra = {}) => ({ slug, status: 'graded', grade: { score }, ...extra });
  const leads = [lead('built-by-hand', 70), lead('online', 65, { previewUrl: 'https://preview.example/a' }), lead('waiting', 50)];
  const builtByHand = (l) => l.slug === 'built-by-hand';
  assert.deepEqual(pickLeads(leads, { top: 5 }, () => false, builtByHand).map((l) => l.slug), ['waiting']);
});

test('--area keeps the robot in one town', () => {
  const lead = (slug, score, area) => ({ slug, status: 'graded', grade: { score }, area });
  const leads = [lead('northlake-cafe', 60, 'Northlake, TX'), lead('justin-garage', 45, 'Justin, TX')];
  const none = () => false;
  assert.deepEqual(pickLeads(leads, { area: 'justin, tx ' }, none, none).map((l) => l.slug), ['justin-garage']);
  assert.deepEqual(pickLeads(leads, {}, none, none).map((l) => l.slug), ['northlake-cafe']);
});
