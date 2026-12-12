import { definePlugin, type ReadChannel } from "@signalbox/core"
import { Client, GatewayIntentBits, REST, Routes } from "discord.js"
import { toApplicationCommand, type CommandSpec } from "./commands"
import { toCommandEvent, toComponentEvent, type CommandEvent, type ComponentEvent } from "./interactions"
import { toEditOptions, toMessageOptions, type MessageInput } from "./messages"

/** The bot's event map. */
export type DiscordBotEvents = {
    /** Emitted whenever a registered slash command is invoked. */
    command: CommandEvent
    /** Emitted whenever a button with a `customId` is clicked. */
    component: ComponentEvent
    /** Emitted whenever a member joins, leaves or moves between voice channels (needs the `GuildVoiceStates` intent). */
    voiceChannelOccupancy: VoiceChannelOccupancyEvent
}

/** A member's voice-channel change, emitted on the bot's channel as the `voiceChannelOccupancy` event. */
export interface VoiceChannelOccupancyEvent {
    /** The guild the change happened in. */
    guildId: string
    /** Discord user id of the member. */
    userId: string
    /** The voice channel the member is now in; null after leaving. */
    channelId: string | null
    /** The voice channel the member was in before; null when joining. */
    previousChannelId: string | null
}

/** Options for {@link discordBotPlugin}. */
export interface DiscordBotOptions {
    /** The Discord bot token. */
    token: string
    /** Register commands to this guild (instant) instead of globally (~1h propagation). */
    guildId?: string
    /** Slash commands to register on startup. */
    commands?: CommandSpec[]
    /**
     * Gateway intents to request in addition to `Guilds`, e.g. `"GuildMembers"` for {@link DiscordBotApi.members}
     * or `"GuildVoiceStates"` for the `voiceChannelOccupancy` event. Privileged intents such as `GuildMembers` must also be
     * enabled for the bot in the Discord developer portal.
     */
    intents?: (keyof typeof GatewayIntentBits)[]
}

/** The bot surface exposed to workflows as `ctx.plugins.<name>`. */
export interface DiscordBotApi {
    /** Subscribe to slash commands via `events.flow("command")` and button clicks via `events.flow("component")`. */
    events: ReadChannel<DiscordBotEvents>
    /**
     * Send a message to a channel or thread.
     * @param channelId the target channel or thread id
     * @param message the message text or message
     * @returns the sent message's id
     */
    send: (channelId: string, message: MessageInput) => Promise<string>
    /**
     * Direct-message a user.
     * @param userId the target user id
     * @param message the message text or message
     * @returns the sent message's id
     */
    dm: (userId: string, message: MessageInput) => Promise<string>
    /**
     * Edit a message the bot sent. Fields left out of a message object keep their current value.
     * @param channelId the channel or thread holding the message
     * @param messageId the message id
     * @param message the new text or message
     */
    edit: (channelId: string, messageId: string, message: MessageInput) => Promise<void>
    /**
     * Start a thread under a message; post into it with `send(threadId, …)`.
     * @param channelId the channel holding the message
     * @param messageId the message to start the thread from
     * @param name the thread name
     * @returns the thread's id
     */
    startThread: (channelId: string, messageId: string, name: string) => Promise<string>
    /**
     * List the members holding a role, fetched fresh from Discord (needs the `GuildMembers` intent).
     * @param roleId the role id; the guild id selects `@everyone`
     * @param guildId the guild; defaults to the `guildId` option
     * @returns the members' user ids, bots included
     */
    members: (roleId: string, guildId?: string) => Promise<string[]>
}

/**
 * Plugin running a Discord gateway bot (discord.js): registers slash commands, emits
 * command, button and voice events on its channel, and can send, edit and thread messages.
 * @param options the bot token, optional target guild, commands to register and extra intents
 */
export const discordBotPlugin = (options: DiscordBotOptions) => {
    const intents = new Set([GatewayIntentBits.Guilds, ...(options.intents ?? []).map(name => GatewayIntentBits[name])])
    const client = new Client({ intents: [...intents] })

    return definePlugin<DiscordBotApi, DiscordBotEvents>({
        name: "discord-bot",
        init: ctx => {
            client.on("interactionCreate", interaction => {
                if (interaction.isChatInputCommand()) ctx.channel.emit("command", toCommandEvent(interaction))
                else if (interaction.isButton()) ctx.channel.emit("component", toComponentEvent(interaction))
            })

            client.on("voiceStateUpdate", (previous, current) => {
                if (previous.channelId === current.channelId) return
                ctx.channel.emit("voiceChannelOccupancy", {
                    guildId: current.guild.id,
                    userId: current.id,
                    channelId: current.channelId,
                    previousChannelId: previous.channelId,
                })
            })

            client.on("error", error => {
                ctx.fail(error)
            })

            const textChannel = async (channelId: string) => {
                const channel = await client.channels.fetch(channelId)
                if (!channel?.isSendable()) throw new Error(`channel ${channelId} is not a text channel`)
                return channel
            }

            const send: DiscordBotApi["send"] = async (channelId, message) => {
                const channel = await textChannel(channelId)
                return (await channel.send(toMessageOptions(message))).id
            }

            const dm: DiscordBotApi["dm"] = async (userId, message) => {
                const user = await client.users.fetch(userId)
                return (await user.send(toMessageOptions(message))).id
            }

            const edit: DiscordBotApi["edit"] = async (channelId, messageId, message) => {
                const channel = await textChannel(channelId)
                await channel.messages.edit(messageId, toEditOptions(message))
            }

            const startThread: DiscordBotApi["startThread"] = async (channelId, messageId, name) => {
                const channel = await textChannel(channelId)
                const message = await channel.messages.fetch(messageId)
                return (await message.startThread({ name })).id
            }

            const members: DiscordBotApi["members"] = async (roleId, guildId = options.guildId) => {
                if (guildId === undefined) throw new Error("members() needs a guildId (argument or plugin option)")
                const guild = await client.guilds.fetch(guildId)
                const all = await guild.members.fetch()
                return [...all.filter(member => member.roles.cache.has(roleId)).keys()]
            }

            ctx.onStop(() => client.destroy())

            return { events: ctx.channel, send, dm, edit, startThread, members }
        },
        setup: async ctx => {
            await client.login(options.token)

            const appId = client.application?.id
            if (options.commands && options.commands.length > 0 && appId !== undefined) {
                const rest = new REST().setToken(options.token)
                const body = options.commands.map(toApplicationCommand)
                await rest.put(
                    options.guildId !== undefined
                        ? Routes.applicationGuildCommands(appId, options.guildId)
                        : Routes.applicationCommands(appId),
                    { body },
                )
            }

            ctx.log(`logged in as ${client.user?.tag ?? "bot"}`)
        },
    })
}
