/**
 * # Cocoon/Test/Reverse/Function/DebugFocusStackFrame.ts: test body proving debug.focusStackFrame maps focus DTOs and clears on null.
 *
 * @module Test/Reverse/Function/DebugFocusStackFrame
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert debug.focusStackFrame maps DTOs and clears focus for null. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Request(
		"debug.focusStackFrame",

		JSON.stringify({
			focus: {
				frameId: 3,

				kind: "stackFrame",

				sessionId: "s1",

				threadId: 2,
			},
		}),
	);

	await Reverse.Request(
		"debug.focusStackFrame",

		JSON.stringify({
			focus: { kind: "thread", sessionId: "s1", threadId: 2 },
		}),
	);

	await Reverse.Request(
		"debug.focusStackFrame",

		JSON.stringify({ focus: null }),
	);

	expect(RPC.Calls[0]!.Shape).toBe("ExtHostDebugService");

	expect(RPC.Calls[0]!.Method).toBe("$acceptStackFrameFocus");

	expect(RPC.Calls[0]!.Args).toEqual([
		{
			frameId: 3,

			kind: "stackFrame",

			sessionId: "s1",

			threadId: 2,
		},
	]);

	expect(RPC.Calls[1]!.Args).toEqual([
		{ kind: "thread", sessionId: "s1", threadId: 2 },
	]);

	expect(RPC.Calls[2]!.Args).toEqual([undefined]);
};
