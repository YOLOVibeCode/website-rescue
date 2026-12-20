# Exercise 2: grade the old site

A score of 40 or more means the site is worth rebuilding. Each "yes" also becomes one sentence you can say on the call. Grade the site on your phone first, then on a computer, using the [scorecard](../templates/scorecard.md). Check your answers with the grader:

```bash
npm run grade -- https://their-site.com
```

| Check | How to tell | Points if yes |
| --- | --- | --- |
| No website of its own | The link goes to Facebook, Instagram, or an ordering page | 60 |
| Not secure | The address bar shows "Not secure" or no lock | 25 |
| Tiny on a phone | You have to pinch and zoom to read it | 25 |
| Old footer year | The copyright says 4 or more years ago | 15 |
| Early-2000s look | Scrolling text, boxy tables, odd fonts, Flash | 10 to 20 |
| Placeholder title | The browser tab says "Your Business" or "Home" | 10 |
| Old site builder | It says FrontPage, Dreamweaver, or a very old WordPress | 10 |
| Can't tap to call | Tapping the phone number does nothing | 5 |
| Slow | It takes more than 4 seconds to show up | 5 |

The grader is a robot with rules, and robots make mistakes. Ours once read "Copyright 2017" from a font license hidden in a page's code. If a score looks wrong, look at the page yourself. You are the judge.

Also write down what the current site does well: photos, a menu, reviews, a slogan. Those go on the new site too.

## Your job

- [ ] Fill in every row and add up the points.
- [ ] Write the top two problems as sentences an owner would care about, like "When people look you up on their phone, the page is too small to read."
- [ ] Take two screenshots on your phone: the home page and the contact page.

Next: [Exercise 3: rebuild it](03-rebuild-it.md)
