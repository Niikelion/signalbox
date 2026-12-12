import {
    ButtonStyle,
    ComponentType,
    MessageFlags,
    type APIActionRowComponent,
    type APIButtonComponent,
    type MessageMentionOptions,
} from "discord.js"

/** A button that emits a `component` event when clicked. */
export interface ActionButton {
    /** Id echoed back on the `component` event (max 100 chars). */
    customId: string
    /** The button text. */
    label: string
    /** The button colour. Defaults to `"secondary"`. */
    style?: "primary" | "secondary" | "success" | "danger"
    /** Show the button greyed out and unclickable. */
    disabled?: boolean
}

/** A button that opens a URL; it emits no event. */
export interface LinkButton {
    /** The URL to open. */
    url: string
    /** The button text. */
    label: string
    /** Show the button greyed out and unclickable. */
    disabled?: boolean
}

/** A message button. */
export type Button = ActionButton | LinkButton

/**
 * Who a message may ping. When set, only the listed users and roles (and `@everyone` if enabled)
 * are notified; every other mention renders without a ping. `{}` silences all mentions.
 */
export interface AllowedMentions {
    /** User ids that may be pinged. */
    users?: string[]
    /** Role ids that may be pinged. */
    roles?: string[]
    /** Whether `@everyone` and `@here` may ping. */
    everyone?: boolean
}

/** A message with optional buttons and mention control. */
export interface Message {
    /** The message text. */
    content?: string
    /**
     * Buttons below the message, laid out five per row (at most 25). On edit, omit to keep the
     * current buttons or pass `[]` to remove them.
     */
    buttons?: Button[]
    /** Restrict who the message pings; Discord's default (parse every mention) when omitted. */
    allowedMentions?: AllowedMentions
    /** Post without a push/desktop notification (`@silent`). Ignored on edit. */
    silent?: boolean
}

/** A message: plain text or a {@link Message}. */
export type MessageInput = string | Message

const BUTTONS_PER_ROW = 5
const MAX_BUTTONS = 25

const STYLE = {
    primary: ButtonStyle.Primary,
    secondary: ButtonStyle.Secondary,
    success: ButtonStyle.Success,
    danger: ButtonStyle.Danger,
} as const

const toButton = (button: Button): APIButtonComponent =>
    "url" in button
        ? {
              type: ComponentType.Button,
              style: ButtonStyle.Link,
              url: button.url,
              label: button.label,
              disabled: button.disabled ?? false,
          }
        : {
              type: ComponentType.Button,
              style: STYLE[button.style ?? "secondary"],
              custom_id: button.customId,
              label: button.label,
              disabled: button.disabled ?? false,
          }

/**
 * Lay buttons out in action rows of five.
 * @param buttons the buttons
 * @throws if there are more than 25 buttons
 */
export const toActionRows = (buttons: Button[]): APIActionRowComponent<APIButtonComponent>[] => {
    if (buttons.length > MAX_BUTTONS) throw new Error(`a message can have at most ${MAX_BUTTONS} buttons`)

    const rows: APIActionRowComponent<APIButtonComponent>[] = []
    for (let start = 0; start < buttons.length; start += BUTTONS_PER_ROW) {
        rows.push({
            type: ComponentType.ActionRow,
            components: buttons.slice(start, start + BUTTONS_PER_ROW).map(toButton),
        })
    }
    return rows
}

const toMentionOptions = (mentions: AllowedMentions): MessageMentionOptions => ({
    parse: mentions.everyone === true ? ["everyone"] : [],
    users: mentions.users ?? [],
    roles: mentions.roles ?? [],
})

/** The discord.js message options produced by {@link toMessageOptions}. */
export interface MessageOptions {
    content?: string
    components?: APIActionRowComponent<APIButtonComponent>[]
    allowedMentions?: MessageMentionOptions
    flags?: number
}

/**
 * Convert a {@link MessageInput} into discord.js message options.
 * @param input the message
 * @param extraFlags message flags to add, e.g. ephemeral
 */
export const toMessageOptions = (input: MessageInput, extraFlags = 0): MessageOptions => {
    const message = typeof input === "string" ? { content: input } : input
    const flags = extraFlags | (message.silent === true ? MessageFlags.SuppressNotifications : 0)
    return {
        ...(message.content !== undefined && { content: message.content }),
        ...(message.buttons !== undefined && { components: toActionRows(message.buttons) }),
        ...(message.allowedMentions !== undefined && { allowedMentions: toMentionOptions(message.allowedMentions) }),
        ...(flags !== 0 && { flags }),
    }
}

/**
 * Convert a {@link MessageInput} into discord.js edit options (edits cannot change notification flags).
 * @param input the message
 */
export const toEditOptions = (input: MessageInput): Omit<MessageOptions, "flags"> => {
    const { flags: _flags, ...options } = toMessageOptions(input)
    return options
}
