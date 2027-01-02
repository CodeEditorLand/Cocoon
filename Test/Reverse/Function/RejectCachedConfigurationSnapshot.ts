/**
 * # Cocoon/Test/Reverse/Function/RejectCachedConfigurationSnapshot.ts: negative control proving configuration.changed never falls back to a cached snapshot when payload data is missing.
 *
 * @module Test/Reverse/Function/RejectCachedConfigurationSnapshot
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert configuration.changed never reuses a cached snapshot when payload data is missing. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"configuration.changed",

		JSON.stringify({
			change: { keys: ["css.lint.emptyRules"], overrides: [] },

			configuration: {
				defaults: {
					contents: { css: { lint: { emptyRules: "warning" } } },

					keys: ["css.lint.emptyRules"],

					overrides: [],
				},
			},
		}),
	);

	expect(RPC.Calls).toHaveLength(1);

	await expect(
		Reverse.Notification(
			"configuration.changed",

			JSON.stringify({
				change: { keys: ["css.lint.emptyRules"], overrides: [] },
			}),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message:
			"Cocoon:Reverse:MissingConfiguration:configuration.changed",
	});

	expect(RPC.Calls).toHaveLength(1);
};
