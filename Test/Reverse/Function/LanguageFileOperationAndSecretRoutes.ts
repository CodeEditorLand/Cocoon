/**
 * # Cocoon/Test/Reverse/Function/LanguageFileOperationAndSecretRoutes.ts: test body proving language, will-file-operation and secret routes reach their proxies.
 *
 * @module Test/Reverse/Function/LanguageFileOperationAndSecretRoutes
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

import FileURI from "./FileURI.js";

/** Assert language, will-file-operation and secret routes reach their proxies and reject missing ids. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"$acceptLanguageIds",

		JSON.stringify({ ids: ["typescript", 7, "javascript"] }),
	);

	await Reverse.Notification(
		"ExtHostLanguages$acceptLanguageIds",

		JSON.stringify(["rust"]),
	);

	await Reverse.Notification(
		"$acceptSyntaxHighlightingThemeChanged",

		"{}",
	);

	await Reverse.Notification(
		"ExtHostSecretState$onDidChangePassword",

		JSON.stringify({ extensionId: "acme.ext", key: "token" }),
	);

	await Reverse.Notification(
		"$onDidChangePassword",

		JSON.stringify(["acme.ext", "apiKey"]),
	);

	expect(
		await Reverse.Request(
			"$onWillRunFileOperation",

			JSON.stringify({
				files: [{ uri: "file:///new.ts" }],
				operation: "create",
				timeout: 2500,
			}),
		),
	).toBe("null");

	await Reverse.Request(
		"ExtHostFileSystemEventService$onWillRunFileOperation",

		JSON.stringify({
			files: [
				{
					newUri: "file:///b.ts",
					oldUri: "file:///a.ts",
				},
			],
			operation: "rename",
		}),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostLanguages.$acceptLanguageIds",

			"ExtHostLanguages.$acceptLanguageIds",

			"ExtHostLanguages.$acceptSyntaxHighlightingThemeChanged",

			"ExtHostSecretState.$onDidChangePassword",

			"ExtHostSecretState.$onDidChangePassword",

			"ExtHostFileSystemEventService.$onWillRunFileOperation",

			"ExtHostFileSystemEventService.$onWillRunFileOperation",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([["typescript", "javascript"]]);

	expect(RPC.Calls[1]!.Args).toEqual([["rust"]]);

	expect(RPC.Calls[2]!.Args).toEqual([]);

	expect(RPC.Calls[3]!.Args).toEqual([
		{ extensionId: "acme.ext", key: "token" },
	]);

	expect(RPC.Calls[4]!.Args).toEqual([
		{ extensionId: "acme.ext", key: "apiKey" },
	]);

	expect(RPC.Calls[5]!.Args).toEqual([
		0,

		[{ target: FileURI("/new.ts") }],

		2500,

		CancellationTokenStub,
	]);

	expect(RPC.Calls[6]!.Args).toEqual([
		2,

		[{ source: FileURI("/a.ts"), target: FileURI("/b.ts") }],

		5000,

		CancellationTokenStub,
	]);

	await expect(
		Reverse.Notification(
			"$acceptLanguageIds",

			JSON.stringify({ ids: "nope" }),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingLanguageIDs:$acceptLanguageIds",
	});

	await expect(
		Reverse.Notification(
			"$onDidChangePassword",

			JSON.stringify({ key: "token" }),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message:
			"Cocoon:Reverse:MissingSecretIdentity:$onDidChangePassword",
	});

	await expect(
		Reverse.Request(
			"$onWillRunFileOperation",

			JSON.stringify({ files: [] }),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingOperation:$onWillRunFileOperation",
	});
};
