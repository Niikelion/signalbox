import { describe, expect, it } from "vitest"
import { MessageFlags } from "discord.js"
import { toEditOptions, toMessageOptions, type Button } from "../src/messages"

describe("toMessageOptions", () => {
    it("wraps plain text", () => {
        expect(toMessageOptions("hello")).toEqual({ content: "hello" })
    })

    it("maps action and link buttons into rows of five", () => {
        const buttons: Button[] = [
            ...Array.from({ length: 5 }, (_, index) => ({ customId: `b${index}`, label: `B${index}` })),
            { customId: "skip", label: "Nie będzie mnie", style: "danger", disabled: true },
            { url: "https://example.com", label: "Docs" },
        ]

        const { components } = toMessageOptions({ content: "pick", buttons })

        expect(components?.map(row => row.components.length)).toEqual([5, 2])
        expect(components?.[0]?.components[0]).toEqual({
            type: 2,
            style: 2,
            custom_id: "b0",
            label: "B0",
            disabled: false,
        })
        expect(components?.[1]?.components).toEqual([
            { type: 2, style: 4, custom_id: "skip", label: "Nie będzie mnie", disabled: true },
            { type: 2, style: 5, url: "https://example.com", label: "Docs", disabled: false },
        ])
    })

    it("clears buttons with an empty list", () => {
        expect(toMessageOptions({ buttons: [] })).toEqual({ components: [] })
    })

    it("rejects more than 25 buttons", () => {
        const buttons = Array.from({ length: 26 }, (_, index) => ({ customId: `b${index}`, label: "x" }))
        expect(() => toMessageOptions({ buttons })).toThrow("at most 25 buttons")
    })

    it("restricts mentions to the listed users and roles", () => {
        expect(toMessageOptions({ content: "hi", allowedMentions: {} }).allowedMentions).toEqual({
            parse: [],
            users: [],
            roles: [],
        })
        expect(
            toMessageOptions({ content: "hi", allowedMentions: { users: ["u1"], roles: ["r1"], everyone: true } })
                .allowedMentions,
        ).toEqual({ parse: ["everyone"], users: ["u1"], roles: ["r1"] })
    })

    it("combines the silent flag with extra flags", () => {
        expect(toMessageOptions({ content: "hi", silent: true }, MessageFlags.Ephemeral).flags).toBe(
            MessageFlags.SuppressNotifications | MessageFlags.Ephemeral,
        )
    })
})

describe("toEditOptions", () => {
    it("drops notification flags and leaves omitted fields out", () => {
        expect(toEditOptions({ content: "Odwołane", silent: true })).toEqual({ content: "Odwołane" })
    })
})
