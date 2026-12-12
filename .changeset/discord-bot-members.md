---
"@signalbox/discord-bot": minor
---

Intents, role members and voice events for `@signalbox/discord-bot`.

- `intents` option requests gateway intents beyond `Guilds`, e.g. `"GuildMembers"` or `"GuildVoiceStates"`.
- `members(roleId, guildId?)` returns the user ids holding a role, fetched at call time (needs `GuildMembers`).
- `voiceChannelOccupancy` event (`guildId`, `userId`, `channelId`, `previousChannelId`) fires when a member joins, leaves
  or moves between voice channels (needs `GuildVoiceStates`).
