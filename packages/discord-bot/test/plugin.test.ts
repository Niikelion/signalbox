/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest"

const discord = vi.hoisted(() => ({ client: undefined as any }))

vi.mock("discord.js", async importOriginal => {
    const actual = await importOriginal<typeof import("discord.js")>()
    const { EventEmitter } = await import("node:events")
    class FakeClient extends EventEmitter {
        channels = { fetch: vi.fn() }
        users = { fetch: vi.fn() }
        destroy = vi.fn()
        constructor(readonly options: unknown) {
            super()
            discord.client = this
        }
    }
    return { ...actual, Client: FakeClient }
})

const { discordBotPlugin } = await import("../src/plugin")

const makeBot = async () => {
    const emit = vi.fn()
    const api = await discordBotPlugin({ token: "token" }).init({
        channel: { emit },
        fail: vi.fn(),
        onStop: vi.fn(),
    } as any)
    return { api, emit, client: discord.client }
}

const fakeChannel = (sendable = true) => ({
    isSendable: () => sendable,
    send: vi.fn().mockResolvedValue({ id: "sent-1" }),
    messages: {
        edit: vi.fn().mockResolvedValue(undefined),
        fetch: vi.fn().mockResolvedValue({ startThread: vi.fn().mockResolvedValue({ id: "thread-1" }) }),
    },
})

describe("discordBotPlugin", () => {
    beforeEach(() => {
        discord.client = undefined
    })

    it("sends a message and returns its id", async () => {
        const { api, client } = await makeBot()
        const channel = fakeChannel()
        client.channels.fetch.mockResolvedValue(channel)

        const id = await api.send("channel-1", { content: "Spotkanie", allowedMentions: {} })

        expect(id).toBe("sent-1")
        expect(channel.send).toHaveBeenCalledWith({
            content: "Spotkanie",
            allowedMentions: { parse: [], users: [], roles: [] },
        })
    })

    it("rejects sending to a non-text channel", async () => {
        const { api, client } = await makeBot()
        client.channels.fetch.mockResolvedValue(fakeChannel(false))

        await expect(api.send("voice-1", "hi")).rejects.toThrow("channel voice-1 is not a text channel")
    })

    it("DMs a user and returns the message id", async () => {
        const { api, client } = await makeBot()
        const send = vi.fn().mockResolvedValue({ id: "dm-1" })
        client.users.fetch.mockResolvedValue({ send })

        expect(await api.dm("user-1", "hi")).toBe("dm-1")
        expect(send).toHaveBeenCalledWith({ content: "hi" })
    })

    it("edits a message", async () => {
        const { api, client } = await makeBot()
        const channel = fakeChannel()
        client.channels.fetch.mockResolvedValue(channel)

        await api.edit("channel-1", "message-1", { content: "Odwołane", buttons: [] })

        expect(channel.messages.edit).toHaveBeenCalledWith("message-1", { content: "Odwołane", components: [] })
    })

    it("starts a thread under a message", async () => {
        const { api, client } = await makeBot()
        const channel = fakeChannel()
        client.channels.fetch.mockResolvedValue(channel)

        expect(await api.startThread("channel-1", "message-1", "Podsumowanie")).toBe("thread-1")
        expect(channel.messages.fetch).toHaveBeenCalledWith("message-1")
    })

    it("emits command and component events", async () => {
        const { emit, client } = await makeBot()
        const base = {
            isChatInputCommand: () => false,
            isButton: () => false,
            user: { id: "user-1" },
            channelId: "channel-1",
            guildId: null,
            member: null,
        }

        client.emit("interactionCreate", {
            ...base,
            isChatInputCommand: () => true,
            commandName: "ping",
            options: { data: [], getSubcommand: () => null, getSubcommandGroup: () => null },
        })
        client.emit("interactionCreate", {
            ...base,
            isButton: () => true,
            customId: "skip",
            message: { id: "message-1" },
        })
        client.emit("interactionCreate", base)

        expect(emit.mock.calls.map(([name]) => name)).toEqual(["command", "component"])
        expect(emit.mock.calls[1]?.[1]).toMatchObject({ customId: "skip", messageId: "message-1" })
    })
})
