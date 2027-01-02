/**
 * # Cocoon/Test/Reverse/Function/RejectInvalidRouteFields.ts: negative control proving new routes reject missing required fields and invalid focus.
 *
 * @module Test/Reverse/Function/RejectInvalidRouteFields
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert missing route fields and invalid focus answer explicit InvalidArgument errors. */
export default async (): Promise<void> => {
	const Reverse = CreateReverse(FakeRPC(), ExtHostContext);

	await expect(
		Reverse.Notification(
			"tree.releaseDragOperation",

			JSON.stringify({}),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message:
			"Cocoon:Reverse:MissingOperationUUID:tree.releaseDragOperation",
	});

	await expect(
		Reverse.Request(
			"scm.validateInput",

			JSON.stringify({ value: "x" }),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingHandle:scm.validateInput",
	});

	await expect(
		Reverse.Request(
			"debug.focusStackFrame",

			JSON.stringify({
				focus: { kind: "stackFrame", sessionId: "s1" },
			}),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:InvalidFocus:debug.focusStackFrame",
	});
};
