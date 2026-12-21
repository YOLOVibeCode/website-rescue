# Exercise 3: rebuild it with vibe coding

Vibe coding means you describe what you want in plain English and Claude writes the code. You send six prompts, one at a time, and check each result before sending the next. Plan on about an hour for your first site.

**Under 18?** Claude is only for people 18 and over, so your parent sends the prompts from their account. You write each one in a file called `my-prompts.md` in the site's folder, your parent sends it, and you check what came back. You run `save` yourself; the `claude` line below is your parent's.

## Set up, once per business

In Terminal, inside the website-rescue folder:

```bash
npm run save -- https://their-old-site.com --name "Business Name" --town "Town, ST"
cd sites/their-old-site-com
claude
```

For the practice site, keep `npm run practice` running in one Terminal window and use this in another:

```bash
npm run save -- http://localhost:4322 --name "Rosa's Lawn & Garden" --town "Maple Creek, TX" --slug rosas-lawn-garden
cd sites/rosas-lawn-garden
claude
```

`save` copies the old site's pages into `old/` and its pictures into `images/`, so Claude reads a copy and never needs the internet. If it warns that the site has almost no text (ordering pages often don't), open the page in your browser and type the menu, hours, and phone into `old/facts.txt` yourself.

Before you paste a prompt, replace every `{{...}}` with the real words: `{{BUSINESS}}`, `{{TOWN}}`, `{{URL}}`, and `{{YOUR_NAME}}` (first name only).

## Prompt 1: read the old site

File: [prompts/01-read-the-old-site.md](../prompts/01-read-the-old-site.md)

```text
You are helping me rebuild the website for {{BUSINESS}} in {{TOWN}}. Their current site is {{URL}}. I saved its pages in the folder old/ and its pictures in images/.

Read every file in old/ and look at images/index.txt. Then write notes.md with these headings:
- Business: name, what they sell or do, town
- Contact: phone, email, address, hours
- Services or menu: every item, with prices exactly as written
- Pages: each page on the old site and what is on it
- Good stuff to keep: slogans, reviews with the reviewer's name, photos worth reusing (by file name)
- Problems: what is broken, outdated, or hard to use
- Missing facts: anything a customer needs that the old site does not say

Copy facts exactly. Do not guess or invent anything. If two pages disagree (for example, different hours), list both under Missing facts. Do not build the website yet.
```

Then open `notes.md` and check three facts against the old site yourself.

## Prompt 2: plan

File: [prompts/02-plan.md](../prompts/02-plan.md)

```text
Read notes.md. Write plan.md for a new website for {{BUSINESS}}:
- The one thing we most want a visitor to do (call, order, book, or visit), and where that button goes
- The sections of the page, in order, with one line each on what goes in them
- Colors: 2 or 3, picked to match their logo or photos, with hex codes
- Fonts: one for headings and one for text, from Google Fonts
- Which photos from images/ go where

Keep it to one page unless the old site has a lot of content (more than about 8 services or a long menu). Then stop so I can read the plan.
```

Then read `plan.md`. Don't like a color or the order? Say so in your own words: "make the main color dark green". This is the fun part.

## Prompt 3: build

File: [prompts/03-build.md](../prompts/03-build.md)

```text
Build the website from plan.md and notes.md.

Rules:
- One file, index.html, with the CSS inside it. No frameworks and no build step. It must open by double-clicking.
- Design for a phone first, then make it look good on a laptop.
- Use only facts from notes.md. Never invent prices, reviews, awards, years in business, or hours. Where a fact is missing, show [ASK OWNER] so we can find it later.
- Put a big tap-to-call button near the top on phones, using the real phone number in a tel: link.
- Use photos from images/ with alt text that describes them. If there are none, use colors and simple shapes, not stock photos of people.
- Add this banner at the very top of the page: "Preview made by {{YOUR_NAME}} for {{BUSINESS}}. Not the official website yet."
- Add <meta name="robots" content="noindex"> so search engines skip the preview.
- Give the page a real title: "{{BUSINESS}} | {{TOWN}}".

When you are done, tell me in 3 lines what you built.
```

Then double-click `index.html` to open it in your browser.

## Prompt 4: phone check

File: [prompts/04-phone-check.md](../prompts/04-phone-check.md)

```text
Check index.html like a picky customer on a phone that is 375 pixels wide:
- Can I tap the phone number and call?
- Can I find the hours and the address in 5 seconds?
- Is any text smaller than 16 pixels, or any button smaller than 44 pixels tall?
- Does anything stick out sideways and make the page wiggle?
- Do all the pictures load and have alt text?
- Is every fact on the page also in notes.md? Remove anything that is not.

Fix what you find. Then list each fix in one line.
```

## Prompt 5: before and after

File: [prompts/05-before-after.md](../prompts/05-before-after.md)

```text
Write before-after.md: five short bullet points comparing the old site with the new one, written for the owner of {{BUSINESS}}, who is busy and not a computer person. Talk about what customers notice: reading it on a phone, finding the phone number, looking trustworthy, loading fast, showing up on Google. No technical words. Every point must be true for these two sites.
```

## Prompt 6: hand-off

File: [prompts/06-handoff.md](../prompts/06-handoff.md)

```text
Write handoff.md for the person who will put this preview online. Include:
- Business name, town, phone, and the old web address
- Every [ASK OWNER] left on the page, and what question to ask the owner for each
- The files the site needs (index.html and any images it uses)
- Anything you are unsure about

Then check that index.html only uses images that exist in images/.
```

## When something looks wrong, just say so

"The menu is too long, split it into tabs." "The call button is hard to see." "Put the truck photo at the top." Short, specific asks work best. You are the boss; Claude is the builder.

## Your job

- [ ] All six prompts done, and `index.html` opens on your computer.
- [ ] You changed at least one thing in your own words.

Next: [Exercise 4: test it like a customer](04-test-it.md)
