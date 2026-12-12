/** One option of a slash command or subcommand. */
export interface CommandOption {
    /** Option name (lowercase). */
    name: string
    /** Help text shown in Discord. */
    description: string
    /**
     * The option's value type. `user`, `role`, `channel` and `mentionable` let the user pick
     * an entity in Discord; the event carries its id as a string.
     */
    type: "string" | "integer" | "boolean" | "user" | "channel" | "role" | "mentionable"
    /** Whether the user must supply it. Defaults to false. */
    required?: boolean
}

/** A subcommand: `/<command> <name>` or `/<command> <group> <name>`. */
export interface SubcommandSpec {
    /** Subcommand name. */
    name: string
    /** Help text shown in Discord. */
    description: string
    /** The subcommand's options, if any. */
    options?: CommandOption[]
}

/** A group of subcommands: `/<command> <name> <subcommand>`. */
export interface SubcommandGroupSpec {
    /** Group name. */
    name: string
    /** Help text shown in Discord. */
    description: string
    /** The subcommands in this group. */
    subcommands: SubcommandSpec[]
}

/**
 * A slash command declaration. A command either takes `options` directly, or is split into
 * `subcommands` and/or `groups` — Discord does not allow both.
 */
export interface CommandSpec {
    /** Command name (what the user types after `/`). */
    name: string
    /** Help text shown in Discord. */
    description: string
    /** The command's options, if any. */
    options?: CommandOption[]
    /** Subcommands, invoked as `/<command> <subcommand>`. */
    subcommands?: SubcommandSpec[]
    /** Subcommand groups, invoked as `/<command> <group> <subcommand>`. */
    groups?: SubcommandGroupSpec[]
}

// Discord application-command option types
const OPTION_TYPE = {
    subcommand: 1,
    group: 2,
    string: 3,
    integer: 4,
    boolean: 5,
    user: 6,
    channel: 7,
    role: 8,
    mentionable: 9,
} as const

/** One entry of {@link ApplicationCommand.options}: a value option, subcommand or subcommand group. */
export interface ApplicationCommandOption {
    /** Discord option type: 1 subcommand, 2 group, 3–9 value types. */
    type: number
    /** Option, subcommand or group name. */
    name: string
    /** Help text shown in Discord. */
    description: string
    /** Set on value options only. */
    required?: boolean
    /** Set on subcommands and subcommand groups only. */
    options?: ApplicationCommandOption[]
}

/** The raw Discord application-command JSON produced by {@link toApplicationCommand}. */
export interface ApplicationCommand {
    /** Command name. */
    name: string
    /** Help text shown in Discord. */
    description: string
    /** Value options, or subcommands and groups. */
    options: ApplicationCommandOption[]
}

const toOption = (option: CommandOption): ApplicationCommandOption => ({
    type: OPTION_TYPE[option.type],
    name: option.name,
    description: option.description,
    required: option.required ?? false,
})

const toSubcommand = (spec: SubcommandSpec): ApplicationCommandOption => ({
    type: OPTION_TYPE.subcommand,
    name: spec.name,
    description: spec.description,
    options: (spec.options ?? []).map(toOption),
})

const toGroup = (spec: SubcommandGroupSpec): ApplicationCommandOption => ({
    type: OPTION_TYPE.group,
    name: spec.name,
    description: spec.description,
    options: spec.subcommands.map(toSubcommand),
})

/**
 * Convert a {@link CommandSpec} into the Discord application-command JSON used for registration.
 * @param spec the command declaration
 * @throws if the command mixes `options` with `subcommands` or `groups`
 */
export const toApplicationCommand = (spec: CommandSpec): ApplicationCommand => {
    const options = spec.options ?? []
    const nested = [...(spec.subcommands ?? []).map(toSubcommand), ...(spec.groups ?? []).map(toGroup)]
    if (options.length > 0 && nested.length > 0) {
        throw new Error(`command "${spec.name}" cannot have both options and subcommands`)
    }

    return {
        name: spec.name,
        description: spec.description,
        options: nested.length > 0 ? nested : options.map(toOption),
    }
}
