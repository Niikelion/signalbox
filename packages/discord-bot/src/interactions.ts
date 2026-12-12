import {
    ApplicationCommandOptionType,
    MessageFlags,
    type ButtonInteraction,
    type ChatInputCommandInteraction,
    type CommandInteractionOption,
} from "discord.js"
import { toEditOptions, toMessageOptions, type MessageInput } from "./messages"

/** The invoking member's guild standing, for permission checks in workflows. */
export interface MemberInfo {
    /** The guild the interaction happened in. */
    guildId: string
    /** Ids of the member's roles (excluding `@everyone`). */
    roleIds: string[]
    /** The member's resolved permission names in the channel, e.g. `"Administrator"`, `"ManageGuild"`. */
    permissions: string[]
    /** Whether the member owns the guild. */
    isOwner: boolean
}

/** Options for replying to an interaction. */
export interface ReplyOptions {
    /** Show the reply only to the invoker. Defaults to true. */
    ephemeral?: boolean
}

/** A slash-command invocation, emitted on the bot's channel as the `command` event. */
export interface CommandEvent {
    /** The command name (without the leading `/`). */
    command: string
    /** The subcommand group, when the command was invoked as `/<command> <group> <subcommand>`. */
    group?: string
    /** The subcommand, when the command has subcommands. */
    subcommand?: string
    /**
     * The supplied option values of the invoked (sub)command, keyed by option name. `user`,
     * `role`, `channel` and `mentionable` options carry the picked entity's id.
     */
    options: Record<string, string | number | boolean>
    /** Discord user id of the invoker. */
    userId: string
    /** Channel id the command was used in. */
    channelId: string
    /** The invoker's roles and permissions; undefined outside a guild (DMs). */
    member?: MemberInfo
    /**
     * Reply to the invocation.
     * @param message the reply text or message
     * @param options reply options; ephemeral by default
     */
    reply: (message: MessageInput, options?: ReplyOptions) => Promise<void>
}

/** A button click, emitted on the bot's channel as the `component` event. */
export interface ComponentEvent {
    /** The clicked button's `customId`. */
    customId: string
    /** Discord user id of the clicker. */
    userId: string
    /** Channel id of the message carrying the button. */
    channelId: string
    /** Id of the message carrying the button. */
    messageId: string
    /** The clicker's roles and permissions; undefined outside a guild (DMs). */
    member?: MemberInfo
    /**
     * Reply to the click with a new message. Respond with either `reply` or `update`, once.
     * @param message the reply text or message
     * @param options reply options; ephemeral by default
     */
    reply: (message: MessageInput, options?: ReplyOptions) => Promise<void>
    /**
     * Edit the message carrying the button, e.g. to refresh a counter.
     * @param message the new text or message
     */
    update: (message: MessageInput) => Promise<void>
}

type Interaction = ChatInputCommandInteraction | ButtonInteraction

const isNesting = (option: CommandInteractionOption) =>
    option.type === ApplicationCommandOptionType.Subcommand ||
    option.type === ApplicationCommandOptionType.SubcommandGroup

/**
 * Collect the value options of the invoked (sub)command, descending through any subcommand group
 * and subcommand.
 * @param data the interaction's top-level options
 */
export const leafOptions = (data: readonly CommandInteractionOption[]): Record<string, string | number | boolean> => {
    const [first] = data
    if (first !== undefined && isNesting(first)) return leafOptions(first.options ?? [])

    const values: Record<string, string | number | boolean> = {}
    for (const option of data) {
        if (option.value !== undefined) values[option.name] = option.value
    }
    return values
}

/**
 * Read the invoker's roles, permissions and ownership; undefined outside a guild.
 * @param interaction the interaction
 */
export const memberInfo = (
    interaction: Pick<Interaction, "guildId" | "guild" | "member" | "memberPermissions" | "user">,
) => {
    const { guildId, member } = interaction
    if (guildId === null || member === null) return undefined

    const roles = Array.isArray(member.roles) ? member.roles : [...member.roles.cache.keys()]
    return {
        guildId,
        roleIds: roles.filter(id => id !== guildId),
        permissions: interaction.memberPermissions?.toArray() ?? [],
        isOwner: interaction.guild?.ownerId === interaction.user.id,
    } satisfies MemberInfo
}

const replyTo =
    (interaction: Interaction): CommandEvent["reply"] =>
    async (message, options) => {
        const ephemeral = options?.ephemeral ?? true
        await interaction.reply(toMessageOptions(message, ephemeral ? MessageFlags.Ephemeral : 0))
    }

/**
 * Build the `command` event for a slash-command interaction.
 * @param interaction the interaction
 */
export const toCommandEvent = (interaction: ChatInputCommandInteraction): CommandEvent => {
    const group = interaction.options.getSubcommandGroup(false) ?? undefined
    const subcommand = interaction.options.getSubcommand(false) ?? undefined
    return {
        command: interaction.commandName,
        ...(group !== undefined && { group }),
        ...(subcommand !== undefined && { subcommand }),
        options: leafOptions(interaction.options.data),
        userId: interaction.user.id,
        channelId: interaction.channelId,
        member: memberInfo(interaction),
        reply: replyTo(interaction),
    }
}

/**
 * Build the `component` event for a button click.
 * @param interaction the interaction
 */
export const toComponentEvent = (interaction: ButtonInteraction): ComponentEvent => ({
    customId: interaction.customId,
    userId: interaction.user.id,
    channelId: interaction.channelId,
    messageId: interaction.message.id,
    member: memberInfo(interaction),
    reply: replyTo(interaction),
    update: async message => {
        await interaction.update(toEditOptions(message))
    },
})
