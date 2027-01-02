/**
 * # Cocoon/Test/Reverse/Function/ApplyConfigurationChanged.ts: test body proving configuration.changed applies the normalized configuration and change.
 *
 * @module Test/Reverse/Function/ApplyConfigurationChanged
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert configuration.changed forwards the six-scope normalized configuration and change. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	const Configuration = {
		defaults: {
			contents: { editor: { fontSize: 14 } },

			keys: ["editor.fontSize"],

			overrides: [],
		},
	};

	const Change = {
		keys: ["editor.fontSize"],

		overrides: [["typescript", ["editor.tabSize"]]],
	};

	await Reverse.Notification(
		"configuration.changed",

		JSON.stringify({ change: Change, configuration: Configuration }),
	);

	expect(RPC.Calls).toHaveLength(1);

	const Call = RPC.Calls[0]!;

	expect(Call.Shape).toBe("ExtHostConfiguration");

	expect(Call.Method).toBe("$acceptConfigurationChanged");

	expect(Call.Args[1]).toEqual(Change);

	const Data = Call.Args[0];

	expect(Data.defaults.contents).toEqual({
		editor: { fontSize: 14 },
	});

	expect(Data.defaults.keys).toEqual(["editor.fontSize"]);

	for (const Scope of [
		"policy",

		"application",

		"userLocal",

		"userRemote",

		"workspace",
	]) {
		expect(Data[Scope]).toEqual({
			contents: {},

			keys: [],

			overrides: [],
		});
	}

	expect(Data.folders).toEqual([]);

	expect(Data.configurationScopes).toEqual([]);
};
