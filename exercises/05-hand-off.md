# Exercise 5: hand off for a preview

Your part ends with two files and one message. Your parent's part ends with a private link in the call board.

## You

- [ ] `handoff.md` and `before-after.md` exist and you read them.
- [ ] Tell your parent: "The preview for [business] is ready for you to check."

## Your parent

- [ ] Read the page for facts that aren't in `notes.md`. Nothing invented goes out.
- [ ] Confirm the top banner and the noindex tag are there. The robot checks both; check by hand when the site was built by hand.
- [ ] Deploy the folder to a preview address nobody would guess and that doesn't look like the business's domain. Any static host works: Netlify Drop (drag the folder in), Cloudflare Pages, or Vercel.
- [ ] Paste the link into the call board under **Preview link (for a parent)**, then open it on a phone.

## Why previews stay private

A copy of a real business's website on the open web could fool its customers, and it is not ours to publish. So every preview:

- says "Preview made by [name] for [business]. Not the official website yet." across the top,
- carries `<meta name="robots" content="noindex">` so search engines skip it,
- lives at an address that doesn't look like theirs,
- comes down 30 days after the call if there is no sale, and the same day if the owner says no.

Next: [Exercise 6: make the call](06-make-the-call.md)
