/**
 * # Cocoon/Test/Reverse/Function/AuthenticationAndMCPRoutes.ts: test body proving authentication and MCP routes reach their proxies.
 *
 * @module Test/Reverse/Function/AuthenticationAndMCPRoutes
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert authentication and MCP notifications and requests reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"$onDidUnregisterAuthenticationProvider",

		JSON.stringify(["github"]),
	);

	await Reverse.Notification(
		"ExtHostAuthentication$onDidUnregisterAuthenticationProvider",

		JSON.stringify({ providerId: "gitlab" }),
	);

	await Reverse.Notification(
		"$onDidChangeDynamicAuthProviderTokens",

		JSON.stringify(["github", "client-1", [{ accessToken: "a" }]]),
	);

	await Reverse.Notification(
		"ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens",

		JSON.stringify({
			authProviderId: "gitlab",
			clientId: "client-2",
			tokens: [],
		}),
	);

	await Reverse.Notification(
		"$startMcp",

		JSON.stringify([
			"s1",

			{
				defaultCwd: "/w",
				errorOnUserInteraction: true,
				launch: { type: "stdio" },
			},
		]),
	);

	await Reverse.Notification(
		"ExtHostMcp$startMcp",

		JSON.stringify({
			defaultCwd: "/x",
			id: "s2",
			launch: { type: "http" },
		}),
	);

	await Reverse.Request(
		"$substituteVariables",

		JSON.stringify(["file:///w", { command: "node", type: "stdio" }]),
	);

	await Reverse.Request(
		"ExtHostMcp$substituteVariables",

		JSON.stringify({
			value: { type: "http", uri: "http://x" },
			workspaceFolder: "file:///w2",
		}),
	);

	await Reverse.Request(
		"$expandEnvironmentVariables",

		JSON.stringify([{ command: "node", type: "stdio" }, "${env:FOO}"]),
	);

	await Reverse.Request(
		"ExtHostMcp$expandEnvironmentVariables",

		JSON.stringify({
			environmentVariableExpansion: "${env:BAR}",
			launch: { type: "stdio" },
		}),
	);

	await Reverse.Request(
		"$resolveMcpPolicyVariables",

		JSON.stringify(["A", "B"]),
	);

	await Reverse.Request(
		"ExtHostMcp$resolveMcpPolicyVariables",

		JSON.stringify({ values: ["C"] }),
	);

	await Reverse.Request("$waitForInitialCollectionProviders", "[]");

	await Reverse.Request(
		"ExtHostMcp$waitForInitialCollectionProviders",

		"null",
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostAuthentication.$onDidUnregisterAuthenticationProvider",

			"ExtHostAuthentication.$onDidUnregisterAuthenticationProvider",

			"ExtHostAuthentication.$onDidChangeDynamicAuthProviderTokens",

			"ExtHostAuthentication.$onDidChangeDynamicAuthProviderTokens",

			"ExtHostMcp.$startMcp",

			"ExtHostMcp.$startMcp",

			"ExtHostMcp.$substituteVariables",

			"ExtHostMcp.$substituteVariables",

			"ExtHostMcp.$expandEnvironmentVariables",

			"ExtHostMcp.$expandEnvironmentVariables",

			"ExtHostMcp.$resolveMcpPolicyVariables",

			"ExtHostMcp.$resolveMcpPolicyVariables",

			"ExtHostMcp.$waitForInitialCollectionProviders",

			"ExtHostMcp.$waitForInitialCollectionProviders",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual(["github"]);

	expect(RPC.Calls[1]!.Args).toEqual(["gitlab"]);

	expect(RPC.Calls[2]!.Args).toEqual([
		"github",

		"client-1",

		[{ accessToken: "a" }],
	]);

	expect(RPC.Calls[3]!.Args).toEqual(["gitlab", "client-2", []]);

	expect(RPC.Calls[4]!.Args).toEqual([
		"s1",

		{
			defaultCwd: "/w",
			errorOnUserInteraction: true,
			launch: { type: "stdio" },
		},
	]);

	expect(RPC.Calls[5]!.Args).toEqual([
		"s2",

		{ defaultCwd: "/x", launch: { type: "http" } },
	]);

	expect(RPC.Calls[6]!.Args).toEqual([
		"file:///w",

		{ command: "node", type: "stdio" },
	]);

	expect(RPC.Calls[7]!.Args).toEqual([
		"file:///w2",

		{ type: "http", uri: "http://x" },
	]);

	expect(RPC.Calls[8]!.Args).toEqual([
		{ command: "node", type: "stdio" },

		"${env:FOO}",
	]);

	expect(RPC.Calls[9]!.Args).toEqual([{ type: "stdio" }, "${env:BAR}"]);

	expect(RPC.Calls[10]!.Args).toEqual([["A", "B"]]);

	expect(RPC.Calls[11]!.Args).toEqual([["C"]]);

	expect(RPC.Calls[12]!.Args).toEqual([]);

	expect(RPC.Calls[13]!.Args).toEqual([]);
};
