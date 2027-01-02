/**
 * # Cocoon/Test/Reverse/Function/RejectUnmappedMethods.ts: negative control proving unknown methods answer explicit unmapped errors.
 *
 * @module Test/Reverse/Function/RejectUnmappedMethods
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert unknown request and notification methods answer explicit unmapped errors. */
export default async (): Promise<void> => {
	const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

	await expect(Reverse.Request("nope", "{}")).rejects.toMatchObject({
		Status: gRPCStatus.NotFound,

		message: "Cocoon:Reverse:UnmappedRequest:nope",
	});

	await expect(Reverse.Notification("nope", "{}")).rejects.toMatchObject({
		Status: gRPCStatus.Unimplemented,

		message: "Cocoon:Reverse:UnmappedNotification:nope",
	});
};
