/**
 * # Cocoon/Test/Reverse/Function/SuppressDuplicateConfigurationChange.ts: test body proving configuration.changed forwards a changed CSS lint value and suppresses exact repeats.
 *
 * @module Test/Reverse/Function/SuppressDuplicateConfigurationChange
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert changed CSS lint values forward once and exact repeats are suppressed. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	const Payload = (EmptyRules: string) =>
		JSON.stringify({
			change: { keys: ["css.lint.emptyRules"], overrides: [] },

			configuration: {
				defaults: {
					contents: { css: { lint: { emptyRules: EmptyRules } } },

					keys: ["css.lint.emptyRules"],

					overrides: [],
				},

				userLocal: {
					contents: { css: { lint: { emptyRules: EmptyRules } } },

					keys: ["css.lint.emptyRules"],

					overrides: [],
				},
			},
		});

	await Reverse.Notification("configuration.changed", Payload("warning"));

	await Reverse.Notification("configuration.changed", Payload("error"));

	await Reverse.Notification("configuration.changed", Payload("error"));

	expect(RPC.Calls).toHaveLength(2);

	expect(
		RPC.Calls[1]!.Args[0].defaults.contents.css.lint.emptyRules,
	).toBe("error");

	expect(
		RPC.Calls[1]!.Args[0].userLocal.contents.css.lint.emptyRules,
	).toBe("error");

	expect(RPC.Calls[1]!.Args[1]).toEqual({
		keys: ["css.lint.emptyRules"],

		overrides: [],
	});
};
