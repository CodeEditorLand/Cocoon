/**
 * # Cocoon/Test/Reverse/Function/AdaptTreeChildrenReplies.ts: test body proving tree child requests adapt ExtHostTreeViews.$getChildren replies.
 *
 * @module Test/Reverse/Function/AdaptTreeChildrenReplies
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert tree child requests adapt $getChildren replies for every alias. */
export default async (): Promise<void> => {
	const Calls: any[] = [];

	const Reverse = CreateReverse(
		{
			getProxy: (Identifier: any) =>
				Identifier.sid === "ExtHostTreeViews"
					? {
							$getChildren: async (...Args: any[]) => {
								Calls.push(Args);

								return [
									[
										0,
										{
											collapsibleState: 1,

											handle: "child-1",

											icon: {
												external:
													"file:///icon.png",
											},

											label: { label: "Child" },
										},
									],
								];
							},
						}
					: undefined,
		},

		ExtHostContext,
	);

	const Expected = {
		collapsibleState: 1,

		handle: "child-1",

		icon: "file:///icon.png",

		isCollapsed: true,

		label: "Child",
	};

	expect(
		JSON.parse(
			await Reverse.Request(
				"$provideTreeChildren",

				JSON.stringify({ treeItemHandle: "root", viewId: "v" }),
			),
		),
	).toEqual({ items: [Expected] });

	expect(
		JSON.parse(
			await Reverse.Request(
				"ExtHostTreeView$getChildren",

				JSON.stringify(["v", "root"]),
			),
		),
	).toEqual([Expected]);

	expect(Calls[0]).toEqual(["v", ["root"]]);

	expect(Calls[1]).toEqual(["v", ["root"]]);

	expect(
		JSON.parse(
			await Reverse.Request(
				"$getChildren",

				JSON.stringify(["v"]),
			),
		),
	).toEqual({ items: [Expected] });

	expect(
		JSON.parse(
			await Reverse.Request(
				"$getChildren",

				JSON.stringify(["v", ["root"]]),
			),
		),
	).toEqual({ items: [Expected] });

	expect(Calls[2]).toEqual(["v", undefined]);

	expect(Calls[3]).toEqual(["v", ["root"]]);
};
