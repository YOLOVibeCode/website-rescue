# Exercise 0: set up your computer

You need three things, about 20 minutes, and a parent nearby.

1. **Node.js 20 or newer.** Download it from nodejs.org and install it. Check it in Terminal: `node --version`.
2. **An AI coding agent you are allowed to use.** It writes the website while you give the directions. Claude is only for people 18 and over, so pick by age:
   - **18 or older: Claude Code.** Install it with the instructions at claude.com/claude-code, run `claude` once, and sign in with your own account.
   - **13 to 17: Codex**, OpenAI's coding agent. OpenAI allows 13- to 17-year-olds with a parent's permission. Your parent sets up your ChatGPT account (the Plus plan includes Codex). Install it with `npm install -g @openai/codex`, run `codex` once, and choose Sign in with ChatGPT. The six prompts work in Codex exactly as written: type `codex` wherever these exercises say `claude`.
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
