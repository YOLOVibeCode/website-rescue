# Level up: the robot

After you have rebuilt one site by hand, the robot does the same steps for a whole area and sends one message when previews are ready. It uses the exact six prompts you already know, so you can read everything it did. The robot runs Claude, so an adult runs it: Claude is only for people 18 and over.

```bash
npm run find -- --near "Your Town, ST" --km 8     # 1. find businesses with websites
npm run grade                                     # 2. score every site from 0 to 100
npm run rebuild -- --you Sam --top 1              # 3. save, rebuild and check the best one
npm run board                                     # 4. call them
```

## What each step does

| Step | Tool | What happens | Who checks it |
| --- | --- | --- | --- |
| Find | `tools/find.mjs` | Asks OpenStreetMap for businesses with a website near a place. Skips chains and public offices. | You: is this a real local business? |
| Grade | `tools/grade.mjs` | Reads each home page like a browser and scores it on the scorecard's rules. | You: does the score match what you see? |
| Save | `tools/save.mjs` | Copies the old pages and pictures into `sites/<name>/`. | Nobody: it is a copy. |
| Rebuild | `tools/rebuild.mjs` | Runs Claude Code once per prompt in that folder. Claude can only read and write files there: no shell, no internet. | The robot checks banner, noindex, phone link, phone viewport. |
| Notify | `tools/notify.mjs` | Sends one message: "1 new website preview is ready for a parent to check." | Your parent deploys the good ones. |
| Call | `tools/board.mjs` | The call board, with every result saved to `leads.json`. | You. |

## When it stops for facts

Ordering pages (Square, Clover, Toast) and Facebook pages often show the robot almost no words. When that happens the robot stops after saving and says **needs facts**, before it uses any Claude time. Open the business's page in your browser, type the menu or services, hours, phone and address into `sites/<name>/old/facts.txt`, and run the same command again. The robot picks that business up first.

## Getting the message

The robot sends its "ready" message the first way that is set up:

- **A text message** through Twilio: set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` and `NOTIFY_TO` (several numbers separated by commas).
- **A chat or push message** through a webhook (Slack, Discord, ntfy and others): set `NOTIFY_WEBHOOK`.
- Neither set: it prints the message in Terminal.

Keep these settings in a `.env` file or your password manager, never in the code. The `.gitignore` already keeps `.env` out of git.

## What the robot never does

- It never calls or texts a business. Only people make calls.
- It never puts a preview online. A parent does, after reading it.
- It never rebuilds a business marked **Do not call**.
- It never writes over a site that already has a page, whether you built it by hand or it is already online. To build one over on purpose, name it with `--slug` and add `--again`.

When two people share one computer and scout different towns, add `--area "Town, ST"` (the same words you gave `find --near`) so the robot only picks businesses from that town.

## How much it costs

Each site is six Claude Code requests, and in our test one site took about 18 minutes from start to finish. On a Claude subscription that comes out of the plan's usage, so do one site at a time with `--top 1` and see how much of your limit it uses before you go bigger.

## What our test run did

On the practice site, the robot caught both planted traps (two different sets of hours, and a spring special that expired in 2011), left 10 `[ASK OWNER]` tags instead of guessing, and passed every check. It also added a "Licensed and insured" line tagged `[ASK OWNER]`. Not a lie, but a claim an owner could leave up by accident, which is why a parent reads every page before it goes online.
