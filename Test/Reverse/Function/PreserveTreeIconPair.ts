/**
 * # Cocoon/Test/Reverse/Function/PreserveTreeIconPair.ts: test body proving a { light, dark } tree icon pair is preserved as icon + iconDark.
 *
 * @module Test/Reverse/Function/PreserveTreeIconPair
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert a light/dark tree icon pair survives as icon and iconDark. */
export default async (): Promise<void> => {
	const Result = JSON.parse(
		await CreateReverse(
			{
				getProxy: (Identifier: any) =>
					Identifier.sid === "ExtHostTreeViews"
						? {
								$getChildren: async () => [
									[
										0,
										{
											collapsibleState: 0,

											handle: "child-1",

											icon: {
												dark: {
													external:
														"file:///dark.svg",
												},

												light: {
													external:
														"file:///light.svg",
												},
											},

											label: { label: "Child" },
										},
									],
								],
							}
						: undefined,
			},

			ExtHostContext,
		).Request(
			"$provideTreeChildren",

			JSON.stringify({ treeItemHandle: "root", viewId: "v" }),
		),
	);

	expect(Result.items[0].icon).toBe("file:///light.svg");

	expect(Result.items[0].iconDark).toBe("file:///dark.svg");

	expect(Result.items[0].iconName).toBeUndefined();
};
