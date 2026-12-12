import { describe, expect, it, vi } from "vitest"
import { MessageFlags, type ChatInputCommandInteraction } from "discord.js"
import { toCommandEvent } from "../src/interactions"

const fakeInteraction = (overrides: Record<string, unknown> = {}) => {
    const reply = vi.fn().mockResolvedValue(undefined)
    const interaction = {
        commandName: "meeting",
        options: {
            data: [],
            getSubcommand: () => null,
            getSubcommandGroup: () => null,
        },
        user: { id: "user-1" },
        channelId: "channel-1",
        guildId: "guild-1",
        guild: { ownerId: "owner-1" },
        member: { roles: ["role-a", "role-b"] },
        memberPermissions: { toArray: () => ["ManageGuild"] },
        reply,
        ...overrides,
    } as unknown as ChatInputCommandInteraction
    return { interaction, reply }
}

describe("toCommandEvent", () => {
    it("reads flat command options", () => {
        const { interaction } = fakeInteraction({
            commandName: "remind",
            options: {
                data: [
                    { name: "message", type: 3, value: "standup" },
                    { name: "minutes", type: 4, value: 15 },
                ],
                getSubcommand: () => null,
                getSubcommandGroup: () => null,
            },
        })

        const event = toCommandEvent(interaction)

        expect(event).toMatchObject({
            command: "remind",
            options: { message: "standup", minutes: 15 },
            userId: "user-1",
            channelId: "channel-1",
        })
        expect(event).not.toHaveProperty("subcommand")
        expect(event).not.toHaveProperty("group")
    })

    it("descends into the invoked subcommand group and subcommand", () => {
        const { interaction } = fakeInteraction({
            options: {
                data: [
                    {
                        name: "config",
                        type: 2,
                        options: [
                            {
                                name: "admin-role",
                                type: 1,
                                options: [{ name: "role", type: 8, value: "role-admin" }],
                            },
                        ],
                    },
                ],
                getSubcommand: () => "admin-role",
                getSubcommandGroup: () => "config",
            },
        })

        expect(toCommandEvent(interaction)).toMatchObject({
            command: "meeting",
            group: "config",
            subcommand: "admin-role",
            options: { role: "role-admin" },
        })
    })

    it("reports the member's roles, permissions and ownership", () => {
        const { interaction } = fakeInteraction({ user: { id: "owner-1" } })

        expect(toCommandEvent(interaction).member).toEqual({
            guildId: "guild-1",
            roleIds: ["role-a", "role-b"],
            permissions: ["ManageGuild"],
            isOwner: true,
        })
    })

    it("reads roles from a cached guild member, dropping @everyone", () => {
        const cache = new Map([
            ["guild-1", {}],
            ["role-a", {}],
        ])
        const { interaction } = fakeInteraction({ member: { roles: { cache } } })

        expect(toCommandEvent(interaction).member).toMatchObject({ roleIds: ["role-a"], isOwner: false })
    })

    it("has no member outside a guild", () => {
        const { interaction } = fakeInteraction({ guildId: null, guild: null, member: null })

        expect(toCommandEvent(interaction).member).toBeUndefined()
    })

    it("replies ephemerally by default and publicly on request", async () => {
        const { interaction, reply } = fakeInteraction()
        const event = toCommandEvent(interaction)

        await event.reply("only you")
        await event.reply("everyone", { ephemeral: false })

        expect(reply).toHaveBeenNthCalledWith(1, { content: "only you", flags: MessageFlags.Ephemeral })
        expect(reply).toHaveBeenNthCalledWith(2, { content: "everyone" })
    })
})
