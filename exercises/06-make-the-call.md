# Exercise 6: make the call

The full script, with answers for the things owners say, is in [templates/call-script.md](../templates/call-script.md). The call board fills it in for each business, with the right name, problem, and link:

```bash
npm run board
```

Open http://localhost:4321, fill in **My details** once (your first name, the price, the call-back number), and each card shows a green call button, the preview link, and the script.

## Practice first

Do three pretend calls with a parent playing the owner: a friendly one, a busy one ("I've got 30 seconds"), and one who says no. Switch roles once, so you hear what a pushy caller sounds like.

## The rules for real calls

- Business phone numbers only, during business hours, with a parent in the house.
- Call from a business line your parent sets up, never your own cell.
- Text the preview link only to people who said yes to a text on the call.
- No robocalls and no automatic texts. Every call is a real person dialing by hand.
- "Don't call again" means **Do not call**, forever. The board will hide their call button.

## Pricing

We start at **$350 to switch the site on** and an optional **$20 a month** for hosting and small changes, and the owner pays only once the site is live. Change the numbers in **My details** if your family picks different ones.

## After every call

Tap what happened: No answer, Left voicemail, Call back later, Interested, Sold, Not interested, or Do not call. Add a note and a call-back date. Everything is saved to `leads.json`.

## Your job

- [ ] Three practice calls done.
- [ ] First real call made and logged, whatever happened.

Next: [Exercise 7: after a yes](07-after-a-yes.md)
