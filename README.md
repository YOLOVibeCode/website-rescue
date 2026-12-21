# Website Rescue

A workbook and a small toolkit for teenagers who want to earn their first few hundred dollars by rebuilding local business websites with AI, a parent at their side.

The loop is simple. Find a local business whose website is missing, old, or hard to use on a phone. Rebuild it with vibe coding: you write six plain-English prompts, and Claude Code builds the site from them. A parent puts up a private preview. You call the owner, send the link, and quote a price. When they say yes, the site goes live and you get paid.

Once you have done one by hand, a robot runs the same steps for a whole area and sends a "ready" message, and a call board lines up the calls with a script for each one.

![Before and after: the practice site on a phone, and the robot's preview](docs/before-after.png)

## Start here

| Step | Exercise | You come away with |
| --- | --- | --- |
| 0 | [Set up your computer](exercises/00-setup.md) | Node, Claude Code, and this repo |
| 1 | [Pick a website](exercises/01-pick-a-site.md) | One practice site and one real business |
| 2 | [Grade the old site](exercises/02-grade-the-site.md) | A score and two problems to talk about |
| 3 | [Rebuild it with vibe coding](exercises/03-rebuild-it.md) | A new `index.html`, made with six prompts |
| 4 | [Test it like a customer](exercises/04-test-it.md) | A site that passes the 5-second test |
| 5 | [Hand off for a preview](exercises/05-hand-off.md) | A private preview link |
| 6 | [Make the call](exercises/06-make-the-call.md) | A logged call, whatever happened |
| 7 | [After a yes](exercises/07-after-a-yes.md) | A live site and a paid invoice |
| 8 | [Level up: the robot](exercises/08-the-robot.md) | Previews for a whole area, and a text when they're ready |

Practice first on **Rosa's Lawn & Garden**, a made-up business with a website straight out of 2008 (`npm run practice`). It hides a few traps a careful rebuild should catch.

## What's in the box

```
exercises/      the walkthrough, one file per step
prompts/        the six prompts, used by hand and by the robot
templates/      the call script and the scorecard
practice-site/  Rosa's Lawn & Garden, the made-up business to practice on
call-board/     the page you make calls from
tools/          find, grade, save, rebuild, notify, board (Node 20+, no packages to install)
test/           npm test
```

| Command | What it does |
| --- | --- |
| `npm run practice` | Serves the practice site at http://localhost:4322 |
| `npm run find -- --near "Town, ST" --km 8` | Finds local businesses with websites on OpenStreetMap, skipping chains |
| `npm run grade` | Scores every website from 0 to 100; 40 and up is worth a rebuild |
| `npm run save -- <url> --name "..." --town "..."` | Copies an old site into `sites/<name>/` for Claude to read |
| `npm run rebuild -- --you Sam --top 1` | The robot: saves, rebuilds and checks the best lead, then sends one message |
| `npm run board` | The call board at http://localhost:4321 |
| `npm run notify -- "message"` | Tests your message setup |

<img src="docs/call-board.png" alt="The call board on a phone" width="320">

To try the board with a different list (a demo, or a second town), set `LEADS_FILE=path/to/leads.json` before any command.

## The rules

1. **Never make things up.** The new site uses only facts from the old site or the owner. A missing fact shows as `[ASK OWNER]`.
2. **Previews stay private.** A top banner saying it's a preview, a noindex tag, an address that doesn't look like theirs, and taken down within 30 days if there is no sale.
3. **People make the calls.** Business numbers, business hours, a parent nearby, from a business line. No robocalls, no automatic texts. "Don't call again" means never.
4. **Money goes through a parent.** The family business invoices, and the parent signs.
5. **No passwords on the phone.** A parent handles domain and hosting access after a yes.
6. **The right AI for your age.** Claude is only for people 18 and over. Teenagers 13 to 17 use OpenAI's Codex on their own ChatGPT account, with a parent's permission, and the six prompts work there as written. The robot runs on Claude, so an adult starts it.

Your real leads (`leads.json`) and rebuilt sites (`sites/`) stay on your computer: `.gitignore` keeps them out of git.

## License

MIT
