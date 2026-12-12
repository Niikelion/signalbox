---
"@signalbox/discord-bot": minor
---

Richer slash commands for `@signalbox/discord-bot`.

- Commands can declare `subcommands` and subcommand `groups`; the `command` event carries the invoked
  `group` and `subcommand`, and `options` holds the values of the invoked subcommand.
- New option types `user`, `channel`, `role` and `mentionable`; their values are the picked entity's id.
- The `command` event has a `member` field (`guildId`, `roleIds`, `permissions`, `isOwner`) for permission
  checks in workflows; it is undefined in DMs.
- `reply(content, { ephemeral })` can reply publicly; replies stay ephemeral by default.
