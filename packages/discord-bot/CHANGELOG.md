# @signalbox/discord-bot

## 0.3.0

### Minor Changes

- 435c54d: Richer slash commands for `@signalbox/discord-bot`.

    - Commands can declare `subcommands` and subcommand `groups`; the `command` event carries the invoked
      `group` and `subcommand`, and `options` holds the values of the invoked subcommand.
    - New option types `user`, `channel`, `role` and `mentionable`; their values are the picked entity's id.
    - The `command` event has a `member` field (`guildId`, `roleIds`, `permissions`, `isOwner`) for permission
      checks in workflows; it is undefined in DMs.
    - `reply(content, { ephemeral })` can reply publicly; replies stay ephemeral by default.

- 35b4413: Intents, role members and voice events for `@signalbox/discord-bot`.

    - `intents` option requests gateway intents beyond `Guilds`, e.g. `"GuildMembers"` or `"GuildVoiceStates"`.
    - `members(roleId, guildId?)` returns the user ids holding a role, fetched at call time (needs `GuildMembers`).
    - `voiceChannelOccupancy` event (`guildId`, `userId`, `channelId`, `previousChannelId`) fires when a member joins, leaves
      or moves between voice channels (needs `GuildVoiceStates`).

- 80a7d7d: Interactive messages for `@signalbox/discord-bot`.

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

## 0.2.3

### Patch Changes

- Updated dependencies [49dd5e2]
    - @signalbox/core@0.5.0

## 0.2.2

### Patch Changes

- Updated dependencies [c332137]
    - @signalbox/core@0.4.0

## 0.2.1

### Patch Changes

- Updated dependencies [669a2b7]
    - @signalbox/core@0.3.0

## 0.2.0

### Minor Changes

- 8af3f21: Add `@signalbox/discord-bot`, a Discord gateway bot plugin (discord.js).

    `discordBotPlugin({ token, guildId?, commands })` logs in, registers the given
    slash commands (to a guild for instant updates, or globally), and emits each
    invocation on its channel as a `command` event — `{ command, options, userId,
channelId, reply }` — so workflows subscribe with `events.flow("command")`. It also
    exposes `send(channelId, content)` and `dm(userId, content)`.

### Patch Changes

- Updated dependencies [fc7f053]
- Updated dependencies [a52570e]
- Updated dependencies [a7877e4]
- Updated dependencies [ad7aba3]
- Updated dependencies [41f64fd]
    - @signalbox/core@0.2.0
