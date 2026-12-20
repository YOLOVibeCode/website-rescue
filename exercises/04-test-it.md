# Exercise 4: test it like a customer

The owner will open your link on a phone, probably in a parking lot, for about ten seconds. Test for exactly that.

1. **See it on a phone.** Run `npm run board -- --lan`, open the address it prints on your phone (same Wi-Fi), and tap **Local preview**. On a computer, Chrome's phone view works too: press Cmd+Option+I (Ctrl+Shift+I on Windows), then click the phone icon.
2. **The 5-second test.** Show the page to someone in your family for 5 seconds, then hide it. Ask: "What does this business do? How would you call them?" If they can't answer both, the top of the page needs work.
3. **Tap everything.** The call button should start a call. Every link should go somewhere. Nothing should slide sideways when you scroll.
4. **Check every fact.** Each price, hour, and phone number must match `notes.md`. Count the `[ASK OWNER]` spots. Those become questions for the call.
5. **Compare.** Put the old site and yours side by side on two phones. Would you rather order from yours? If not, tell Claude what to change.

**For the practice site:** did your rebuild keep the spring special from 2011? It expired years ago and should not be on a new site. Did it notice that the home page and the contact page give different hours? A good rebuild shows `[ASK OWNER]` there instead of picking one.

## Your job

- [ ] Passed the 5-second test with one person.
- [ ] Every fact checked against `notes.md`.
- [ ] A list of the `[ASK OWNER]` questions is written down.

Next: [Exercise 5: hand off for a preview](05-hand-off.md)
