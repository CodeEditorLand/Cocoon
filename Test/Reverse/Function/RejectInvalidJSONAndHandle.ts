/**
 * # Cocoon/Test/Reverse/Function/RejectInvalidJSONAndHandle.ts: negative control proving invalid JSON and missing handles are explicit InvalidArgument errors.
 *
 * @module Test/Reverse/Function/RejectInvalidJSONAndHandle
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert malformed JSON and missing handles answer explicit InvalidArgument errors. */
export default async (): Promise<void> => {
	const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

	await expect(
		Reverse.Notification("webview.message", "{"),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:InvalidJSON:webview.message",
	});

	await expect(
		Reverse.Notification("webview.message", "{}"),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingHandle:webview.message",
	});
};
