import { delimiter } from "node:path";

import { expect, test } from "vitest";

import { readFlags } from "../src/flags.ts";

const flagsOf = (
	values: Readonly<Record<string, string | boolean>>,
	env: Readonly<Record<string, string | undefined>> = {},
) => readFlags({ getFlag: (name) => values[name] }, env);

test("flags that were not given take their defaults", () => {
	expect(flagsOf({})).toStrictEqual({
		agent: "auto",
		mode: undefined,
		directories: [],
		mcp: false,
	});
});

test("flags as typed are read as typed", () => {
	const typed = {
		"agy-agent": "registry",
		"agy-mode": "yolo",
		"agy-dir": ["a", "b"].join(delimiter),
		"agy-mcp": true,
	};
	expect(flagsOf(typed)).toStrictEqual({
		agent: "registry",
		mode: "yolo",
		directories: ["a", "b"],
		mcp: true,
	});
});

test("empty, blank and wrongly typed flags fall back to their defaults", () => {
	expect(flagsOf({ "agy-agent": "", "agy-mode": "", "agy-dir": "", "agy-mcp": false })).toStrictEqual({
		agent: "auto",
		mode: undefined,
		directories: [],
		mcp: false,
	});
	expect(flagsOf({ "agy-agent": "zed", "agy-dir": [" ", "", "x"].join(delimiter) })).toMatchObject({
		agent: "auto",
		directories: ["x"],
	});
	expect(flagsOf({ "agy-agent": true, "agy-mode": true, "agy-dir": true, "agy-mcp": "yes" })).toStrictEqual({
		agent: "auto",
		mode: undefined,
		directories: [],
		mcp: false,
	});
});

test("a flag that was not given comes from its environment variable", () => {
	const env = {
		PI_AGY_AGENT: "cli",
		PI_AGY_MODE: "auto",
		PI_AGY_DIR: ["a", "b"].join(delimiter),
		PI_AGY_MCP: "true",
	};
	expect(flagsOf({}, env)).toStrictEqual({
		agent: "cli",
		mode: "auto",
		directories: ["a", "b"],
		mcp: true,
	});
	expect(flagsOf({}, { PI_AGY_MCP: "1" }).mcp).toBe(true);
	expect(flagsOf({}, { PI_AGY_MCP: "no" }).mcp).toBe(false);
});

test("a flag on the command line wins over its environment variable", () => {
	expect(flagsOf({ "agy-mode": "default", "agy-mcp": false }, { PI_AGY_MODE: "auto", PI_AGY_MCP: "1" })).toMatchObject(
		{
			mode: "default",
			mcp: false,
		},
	);
});

test("an empty or unknown environment value falls back like a flag", () => {
	expect(flagsOf({}, { PI_AGY_MODE: "", PI_AGY_AGENT: "zed" })).toMatchObject({ mode: undefined, agent: "auto" });
});
