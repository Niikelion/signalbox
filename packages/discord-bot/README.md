# @signalbox/discord-bot

signalbox plugin: a Discord gateway bot (slash commands, send, DM) via [discord.js](https://discord.js.org).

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

Registers the given slash commands on startup and emits a `command` event per invocation. `send(channelId, content)` and `dm(userId, content)` post messages. Build command payloads by hand or with `toApplicationCommand`.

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

## License

MIT
