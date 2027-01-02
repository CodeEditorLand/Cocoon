/**
 * # Cocoon/Test/Reverse/Function/RejectMissingConfiguration.ts: negative control proving configuration.changed without data or cache is an explicit error.
 *
 * @module Test/Reverse/Function/RejectMissingConfiguration
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert configuration.changed without data or cache fails with MissingConfiguration. */
export default async (): Promise<void> => {
	await expect(
		CreateReverse(FakeRPC(), ExtHostContext).Notification(
			"configuration.changed",

			JSON.stringify({
				change: { keys: ["editor.fontSize"], overrides: [] },
			}),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message:
			"Cocoon:Reverse:MissingConfiguration:configuration.changed",
	});
};
