/**
 * # Cocoon/Test/Reverse/Function/WrapMethodFailures.ts: negative control proving known-method failures are wrapped with the method name.
 *
 * @module Test/Reverse/Function/WrapMethodFailures
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert ext-host failures wrap with the method name and an Internal status. */
export default async (): Promise<void> => {
	await expect(
		CreateReverse(
			{
				getProxy: () => ({
					$resolveWebviewView: async () => {
						throw new Error(
							"No view provider found for 'land.view'",
						);
					},
				}),
			},

			ExtHostContext,
		).Request(
			"webview.resolveView",

			JSON.stringify({ handle: "v", viewId: "land.view" }),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.Internal,

		message:
			"Cocoon:Reverse:Failed:webview.resolveView:No view provider found for 'land.view'",
	});
};
