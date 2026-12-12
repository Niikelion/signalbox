# @signalbox/discord-bot

signalbox plugin: a Discord gateway bot (slash commands, buttons, threads, role members, voice) via [discord.js](https://discord.js.org).

Part of [signalbox](https://github.com/Niikelion/signalbox) — see the [full documentation](https://github.com/Niikelion/signalbox/tree/master/docs).

## Install

```bash
npm install @signalbox/discord-bot
```

## Usage

```ts
import { discordBotPlugin } from "@signalbox/discord-bot"

const plugins = {
    bot: discordBotPlugin({
        token,
        guildId, // register commands to one guild (instant) vs globally (~1h)
        commands: [{ name: "ping", description: "check the bot is alive" }],
    }),
}

// in a workflow:
ctx.plugins.bot.events.flow("command").effect(async cmd => {
    if (cmd.command === "ping") await cmd.reply("pong")
})

await ctx.plugins.bot.dm(userId, "hi there")
```

Registers the given slash commands on startup and emits a `command` event per invocation. `send(channelId, message)` and `dm(userId, message)` post messages and return their ids. Build command payloads by hand or with `toApplicationCommand`.

### Subcommands, entity options and member info

```ts
commands: [
    {
        name: "meeting",
        description: "Manage meetings",
        subcommands: [
            {
                name: "add",
                description: "Add a meeting",
                options: [
                    { name: "channel", description: "Where to announce", type: "channel", required: true },
                    { name: "role", description: "Who attends", type: "role", required: true },
                ],
            },
            { name: "list", description: "List meetings" },
        ],
        groups: [
            { name: "config", description: "Settings", subcommands: [{ name: "show", description: "Show settings" }] },
        ],
    },
]

ctx.plugins.bot.events.flow("command").effect(async cmd => {
    if (cmd.command !== "meeting") return
    const admin = cmd.member?.isOwner || cmd.member?.permissions.includes("Administrator")
    if (cmd.subcommand === "add" && !admin) return cmd.reply("Admins only")
    if (cmd.subcommand === "list") await cmd.reply("…", { ephemeral: false })
})
```

A command takes either `options` or `subcommands`/`groups`, not both. `user`, `channel`, `role` and `mentionable` options arrive as ids. `member` (`guildId`, `roleIds`, `permissions`, `isOwner`) is undefined in DMs. Replies are ephemeral unless `{ ephemeral: false }` is passed.

### Buttons, edits, threads and mentions

```ts
const bot = ctx.plugins.bot

// announce without pinging anyone, with a button
const messageId = await bot.send(channelId, {
    content: `Spotkanie o 18:00 — <@&${roleId}>`,
    buttons: [{ customId: `skip:${meetingId}`, label: "Nie będzie mnie", style: "danger" }],
    allowedMentions: {},
})
const threadId = await bot.startThread(channelId, messageId, "Podsumowanie")
await bot.send(threadId, "Notes go here")

bot.events.flow("component").effect(async click => {
    if (click.customId.startsWith("skip:")) await click.update({ content: "Spotkanie o 18:00 — 1 nieobecny" })
})

// ping only specific users
await bot.send(channelId, { content: "<@123> <@456> za 30 minut", allowedMentions: { users: ["123", "456"] } })

// cancel: rewrite the message and remove its buttons
await bot.edit(channelId, messageId, { content: "Odwołane", buttons: [] })
```

A message is plain text or `{ content, buttons, allowedMentions, silent }`. Buttons are laid out five per row (at most 25); link buttons take a `url` instead of a `customId`. When `allowedMentions` is set, only the listed `users`/`roles` (and `everyone` if true) are pinged. `silent` suppresses push notifications. On `edit`, omitted fields stay as they are. A `component` event must be answered once, with `reply` or `update`.

### Intents, role members and voice

```ts
discordBotPlugin({ token, guildId, intents: ["GuildMembers", "GuildVoiceStates"] })

const attendees = await ctx.plugins.bot.members(roleId) // user ids, fetched at call time

ctx.plugins.bot.events.flow("voiceChannelOccupancy").effect(change => {
    // change.channelId is null after leaving, change.previousChannelId is null when joining
})
```

The bot always requests `Guilds`; `intents` adds more. `members` needs `GuildMembers` and `voiceChannelOccupancy` needs `GuildVoiceStates`; `GuildMembers` is privileged, so also enable "Server Members Intent" for the bot in the Discord developer portal. `voiceChannelOccupancy` fires only when a member's voice channel changes, not on mute or deafen.

## License

MIT
