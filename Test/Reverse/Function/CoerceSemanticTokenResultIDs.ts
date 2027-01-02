/**
 * # Cocoon/Test/Reverse/Function/CoerceSemanticTokenResultIDs.ts: test body proving threaded semantic-token previous result ids coerce to adapter integers.
 *
 * @module Test/Reverse/Function/CoerceSemanticTokenResultIDs
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert stringified semantic-token result ids coerce to adapter integers with a zero fallback. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	for (const Value of ["42", "5:7", "abc", "", -1]) {
		await Reverse.Request(
			"$provideDocumentSemanticTokens",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///s.ts" },

				Value,
			]),
		);
	}

	const Calls = RPC.Calls;

	expect(Calls).toHaveLength(5);

	expect(Calls[0]!.Method).toBe("$provideDocumentSemanticTokens");

	expect(Calls[0]!.Args[2]).toBe(42);

	expect(Calls[1]!.Args[2]).toBe(7);

	expect(Calls[2]!.Args[2]).toBe(0);

	expect(Calls[3]!.Args[2]).toBe(0);

	expect(Calls[4]!.Args[2]).toBe(0);

	for (const Call of Calls) {
		expect(Call.Args[3]).toBe(CancellationTokenStub);
	}
};
