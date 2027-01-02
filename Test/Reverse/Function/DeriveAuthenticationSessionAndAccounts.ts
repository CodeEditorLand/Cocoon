/**
 * # Cocoon/Test/Reverse/Function/DeriveAuthenticationSessionAndAccounts.ts: test body proving ExtHostAuthentication$getSession and $getAccounts derive from $getSessions.
 *
 * @module Test/Reverse/Function/DeriveAuthenticationSessionAndAccounts
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert ExtHostAuthentication$getSession and $getAccounts derive from $getSessions. */
export default async (): Promise<void> => {
	const Calls: any[] = [];

	const Sessions = [
		{
			accessToken: "token-1",
			account: { id: "acct-1", label: "Alice" },
			id: "s1",
			scopes: ["read"],
		},
		{
			accessToken: "token-2",
			account: { id: "acct-1", label: "Alice" },
			id: "s2",
			scopes: ["read"],
		},
		{
			accessToken: "token-3",
			account: { id: "acct-2", label: "Bob" },
			id: "s3",
			scopes: ["read"],
		},
	];

	const Reverse = CreateReverse(
		{
			getProxy: (Identifier: any) =>
				Identifier.sid === "ExtHostAuthentication"
					? {
							$getSessions: async (...Args: any[]) => {
								Calls.push(Args);

								return Sessions;
							},
						}
					: undefined,
		},

		ExtHostContext,
	);

	expect(
		JSON.parse(
			await Reverse.Request(
				"ExtHostAuthentication$getSession",

				JSON.stringify([
					"github",

					["read"],

					{ createIfNone: true },
				]),
			),
		),
	).toEqual(Sessions[0]);

	expect(
		JSON.parse(
			await Reverse.Request(
				"ExtHostAuthentication$getAccounts",

				JSON.stringify(["github"]),
			),
		),
	).toEqual([
		{ id: "acct-1", label: "Alice" },

		{ id: "acct-2", label: "Bob" },
	]);

	expect(Calls[0]).toEqual(["github", ["read"], { createIfNone: true }]);

	expect(Calls[1]).toEqual(["github", [], {}]);
};
