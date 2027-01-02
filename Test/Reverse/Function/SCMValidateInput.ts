/**
 * # Cocoon/Test/Reverse/Function/SCMValidateInput.ts: test body proving scm.validateInput returns the ext host validation tuple unchanged.
 *
 * @module Test/Reverse/Function/SCMValidateInput
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert scm.validateInput serializes the ext host validation tuple unchanged. */
export default async (): Promise<void> => {
	expect(
		await CreateReverse(
			{
				getProxy: () => ({
					$validateInput: async () => [{ value: "bad" }, 2],
				}),
			},

			ExtHostContext,
		).Request(
			"scm.validateInput",

			JSON.stringify({ cursorPosition: 1, handle: 7, value: "x" }),
		),
	).toBe('[{"value":"bad"},2]');
};
