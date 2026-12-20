#!/usr/bin/env node
// Sends a short "ready to call" message. Picks the first way that is set up:
//   1. A text message through Twilio: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM, NOTIFY_TO
//      (NOTIFY_TO can hold several numbers separated by commas)
//   2. A webhook (Slack, Discord, ntfy and others): NOTIFY_WEBHOOK
//   3. Neither: it prints the message here.
//
//   npm run notify -- "3 previews are ready to call"
//
// It never prints keys or tokens, only whether each message went through.

export async function notify(text) {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from, NOTIFY_TO: to, NOTIFY_WEBHOOK: hook } = process.env;
  if (sid && token && from && to) {
    for (const number of to.split(',').map((s) => s.trim()).filter(Boolean)) {
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: { authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ From: from, To: number, Body: text }),
      });
      console.log(`Text to ...${number.slice(-2)}: ${res.ok ? 'sent' : `failed (HTTP ${res.status})`}`);
    }
    return;
  }
  if (hook) {
    const res = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, content: text }) });
    console.log(`Webhook: ${res.ok ? 'sent' : `failed (HTTP ${res.status})`}`);
    return;
  }
  console.log(`\n>>> ${text}\n(Set NOTIFY_WEBHOOK or the TWILIO_* settings to get this as a message.)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await notify(process.argv.slice(2).join(' ') || 'Test message from website-rescue.');
}
