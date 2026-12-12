import { describe, expect, it } from "vitest"
import { toApplicationCommand } from "../src/commands"

describe("toApplicationCommand", () => {
    it("maps a spec to Discord application-command JSON", () => {
        const command = toApplicationCommand({
            name: "remind",
            description: "Set a reminder",
            options: [
                { name: "message", description: "What to remind you about", type: "string", required: true },
                { name: "minutes", description: "In how many minutes", type: "integer" },
                { name: "weekly", description: "Repeat weekly", type: "boolean" },
            ],
        })

        expect(command).toEqual({
            name: "remind",
            description: "Set a reminder",
            options: [
                { type: 3, name: "message", description: "What to remind you about", required: true },
                { type: 4, name: "minutes", description: "In how many minutes", required: false },
                { type: 5, name: "weekly", description: "Repeat weekly", required: false },
            ],
        })
    })

    it("handles a command with no options", () => {
        expect(toApplicationCommand({ name: "ping", description: "pong" }).options).toEqual([])
    })

    it("maps entity-picker option types", () => {
        const command = toApplicationCommand({
            name: "pick",
            description: "Pick things",
            options: [
                { name: "who", description: "A user", type: "user" },
                { name: "where", description: "A channel", type: "channel" },
                { name: "role", description: "A role", type: "role" },
                { name: "any", description: "A user or role", type: "mentionable" },
            ],
        })

        expect(command.options.map(option => option.type)).toEqual([6, 7, 8, 9])
    })

    it("nests subcommands and subcommand groups", () => {
        const command = toApplicationCommand({
            name: "meeting",
            description: "Manage meetings",
            subcommands: [
                {
                    name: "add",
                    description: "Add a meeting",
                    options: [{ name: "channel", description: "Where", type: "channel", required: true }],
                },
                { name: "list", description: "List meetings" },
            ],
            groups: [
                {
                    name: "config",
                    description: "Configure",
                    subcommands: [{ name: "show", description: "Show the config" }],
                },
            ],
        })

        expect(command.options).toEqual([
            {
                type: 1,
                name: "add",
                description: "Add a meeting",
                options: [{ type: 7, name: "channel", description: "Where", required: true }],
            },
            { type: 1, name: "list", description: "List meetings", options: [] },
            {
                type: 2,
                name: "config",
                description: "Configure",
                options: [{ type: 1, name: "show", description: "Show the config", options: [] }],
            },
        ])
    })

    it("rejects a command with both options and subcommands", () => {
        expect(() =>
            toApplicationCommand({
                name: "bad",
                description: "Mixed",
                options: [{ name: "x", description: "x", type: "string" }],
                subcommands: [{ name: "y", description: "y" }],
            }),
        ).toThrow('command "bad" cannot have both options and subcommands')
    })
})
