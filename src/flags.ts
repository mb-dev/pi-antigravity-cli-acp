import { delimiter } from "node:path";

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { z } from "zod";

const flagsSchema = z.object({
	agent: z.enum(["auto", "cli", "registry"]).catch("auto"),
	mode: z.string().min(1).optional().catch(undefined),
	directories: z
		.string()
		.optional()
		.catch(undefined)
		.transform((listed) => (listed ?? "").split(delimiter).filter((entry) => entry.trim() !== "")),
	mcp: z.boolean().catch(false),
});

type Flags = z.output<typeof flagsSchema>;

export function registerFlags(pi: ExtensionAPI) {
	pi.registerFlag("agy-agent", {
		type: "string",
		description: "Antigravity ACP agent to run: auto, cli (agy acp) or registry (installed by Zed)",
	});
	pi.registerFlag("agy-mode", {
		type: "string",
		description: "Antigravity permission mode to start in, for example default, auto or yolo",
	});
	pi.registerFlag("agy-dir", {
		type: "string",
		description: `More directories the Antigravity agent may work in, separated by "${delimiter}"`,
	});
	pi.registerFlag("agy-mcp", {
		type: "boolean",
		description: "Give the Antigravity agent Pi's configured MCP servers, besides its own",
	});
}

type Env = Readonly<Record<string, string | undefined>>;

/**
 * Each flag can also come from an environment variable, such as `PI_AGY_MODE` for
 * `--agy-mode`. A host that runs Pi in its own process, such as an Agent Host
 * Protocol server, has no command line to pass the flag on. A flag given on the
 * command line wins.
 */
export function readFlags(pi: Pick<ExtensionAPI, "getFlag">, env: Env = process.env): Flags {
	const read = (name: string) => pi.getFlag(name) ?? env[`PI_${name.toUpperCase().replaceAll("-", "_")}`];
	const mcp = read("agy-mcp");
	return flagsSchema.parse({
		agent: read("agy-agent"),
		mode: read("agy-mode"),
		directories: read("agy-dir"),
		mcp: typeof mcp === "string" ? ["1", "true"].includes(mcp.trim().toLowerCase()) : mcp,
	});
}
