# Exercise 0: set up your computer

You need three things, about 20 minutes, and a parent nearby.

1. **Node.js 20 or newer.** Download it from nodejs.org and install it. Check it in Terminal: `node --version`.
2. **Claude Code, on an adult's account.** Claude Code is the AI that writes the website while you give the directions. Claude is only for people 18 and over:
   - **Under 18:** your parent installs Claude Code (instructions at claude.com/claude-code) and signs in with their own account. You write every prompt and check every result; your parent sends the prompts.
   - **18 or older:** install it yourself, run `claude` once, and sign in with your own account.
3. **This repo.** In Terminal:

```bash
git clone https://github.com/YOLOVibeCode/website-rescue.git
cd website-rescue
npm test
```

All tests should pass. There is nothing else to install: the tools use only what comes with Node.

**Words you will hear**

| Word | What it means |
| --- | --- |
| Vibe coding | You describe what you want in plain English; the AI writes the code. You judge the result and ask for changes. |
| Prompt | One message to the AI. This repo gives you six of them. |
| Preview | A copy of the new site at a private web address, made only to show the owner. |
| Deploy | Putting a website online. Your parent does this part. |
| Lead | A business you might call. |

Next: [Exercise 1: pick a website](01-pick-a-site.md)
