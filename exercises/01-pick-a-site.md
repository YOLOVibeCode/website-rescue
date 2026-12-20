# Exercise 1: pick a website

Rebuild the made-up practice business first, Rosa's Lawn & Garden, so your first try has no customer watching. Then pick one real business near you.

## The practice site

```bash
npm run practice
```

Open http://localhost:4322 and look around. It was built to look like 2008: scrolling text, tiny type on a phone, a footer that says 2009. It also hides a few traps. Find them before Claude does.

## A real business

Good leads are small local businesses with:

- **No website of their own.** Their Google listing links to Facebook, Instagram, or an online ordering page. These are the best leads.
- **A site that is hard to use on a phone.** You have to pinch and zoom.
- **Obvious mistakes.** A footer from years ago, a browser tab that says "Your Business", a phone number you can't tap.

Two ways to find them:

1. **By hand.** Open Google Maps, search "plumber near [your town]" (or barber, tacos, feed store) and open each listing. Small family businesses in small towns are better bets than new shops in big shopping centers.
2. **With the scout.** It asks OpenStreetMap for every business with a website near a place, skipping chains:

```bash
npm run find -- --near "Your Town, ST" --km 8
npm run grade
```

When we tried the scout around one fast-growing suburb, most local sites were already decent, and the best leads were the businesses with no website at all. Expect the same: a list of 80 businesses may hold only 5 good ones.

## Your job

- [ ] Rebuild the practice site first (Exercises 3 and 4).
- [ ] Pick one real business, and tell your parent which one and why.
- [ ] Write its name, web address, phone, and town at the top of your [scorecard](../templates/scorecard.md).

Next: [Exercise 2: grade the old site](02-grade-the-site.md)
