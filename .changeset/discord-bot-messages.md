---
"@signalbox/discord-bot": minor
---

Interactive messages for `@signalbox/discord-bot`.

- `send` and `dm` return the sent message's id and accept a message object (`content`, `buttons`,
  `allowedMentions`, `silent`) as well as plain text. `send` now throws for a channel that cannot take
  messages instead of silently dropping the message.
- `edit(channelId, messageId, message)` edits a sent message; omitted fields stay unchanged and
  `buttons: []` removes the buttons.
- Buttons with a `customId` emit a `component` event with `reply` and `update` (edit the clicked message).
- `startThread(channelId, messageId, name)` starts a thread under a message and returns its id; post into
  it with `send(threadId, …)`.
- `allowedMentions` limits pings to the listed users and roles; `{}` sends without pinging anyone.
- Command `reply` accepts a message object too.
