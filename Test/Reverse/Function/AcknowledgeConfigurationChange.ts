/**
 * # Cocoon/Test/Reverse/Function/AcknowledgeConfigurationChange.ts: test body proving configuration.change applies full payloads and acknowledges keys-only.
 *
 * @module Test/Reverse/Function/AcknowledgeConfigurationChange
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert legacy configuration.change ignores keys-only payloads and applies full snapshots. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"configuration.change",

		JSON.stringify({
			affected: ["editor.fontSize"],

			keys: ["editor.fontSize"],
		}),
	);

	expect(RPC.Calls).toEqual([]);

	await Reverse.Notification(
		"configuration.change",

		JSON.stringify({
			configuration: {
				workspace: {
					contents: { "editor.tabSize": 4 },

					keys: ["editor.tabSize"],

					overrides: [],
				},
			},

			keys: ["editor.tabSize"],
		}),
	);

	expect(RPC.Calls).toHaveLength(1);

	expect(RPC.Calls[0]!.Shape).toBe("ExtHostConfiguration");

	expect(RPC.Calls[0]!.Method).toBe("$acceptConfigurationChanged");

	expect(RPC.Calls[0]!.Args[0].workspace.contents).toEqual({
		"editor.tabSize": 4,
	});

	expect(RPC.Calls[0]!.Args[1]).toEqual({
		keys: ["editor.tabSize"],

		overrides: [],
	});
};
