/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/TestRunnerRequestRoutes.ts: TestRunnerRequestRoutes.
 *
 * @module Protocol/Reverse/Testing/Route/TestRunnerRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import DecodeBase64Bytes from "../../FileSystem/Buffer/Function/DecodeBase64Bytes.js";

import EncodeBufferReply from "../../FileSystem/Buffer/Function/EncodeBufferReply.js";

import WrapVSBuffer from "../../FileSystem/Buffer/Function/WrapVSBuffer.js";

import TestRunnerBufferOf from "../TestRunner/Function/TestRunnerBufferOf.js";

import TestRunnerScalarOf from "../TestRunner/Function/TestRunnerScalarOf.js";

const TestRunnerRequestRoutes: Record<string, ReverseRoute> = {
	$extensionTestsExecute: {
		Kind: "Request",

		Proxy: "$extensionTestsExecute",

		Run: async (_Payload: any, State: ReverseState) =>
			ProxyOf(State, "ExtHostExtensionService").$extensionTestsExecute(),

		Shape: "ExtHostExtensionService",
	},

	$test_down: {
		Kind: "Request",

		Proxy: "$test_down",

		Run: async (Payload: any, State: ReverseState) =>
			EncodeBufferReply(
				await ProxyOf(State, "ExtHostExtensionService").$test_down(
					TestRunnerScalarOf(Payload, "size"),
				),
			),

		Shape: "ExtHostExtensionService",
	},

	$test_latency: {
		Kind: "Request",

		Proxy: "$test_latency",

		Run: async (Payload: any, State: ReverseState) =>
			ProxyOf(State, "ExtHostExtensionService").$test_latency(
				TestRunnerScalarOf(Payload, "n"),
			),

		Shape: "ExtHostExtensionService",
	},

	$test_up: {
		Kind: "Request",

		Proxy: "$test_up",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = TestRunnerBufferOf(Payload);

			const Bytes =
				Raw instanceof Uint8Array
					? Raw
					: DecodeBase64Bytes(Raw, "$test_up");

			const Packed = await WrapVSBuffer(Bytes);

			return ProxyOf(State, "ExtHostExtensionService").$test_up(Packed);
		},

		Shape: "ExtHostExtensionService",
	},
};

export default TestRunnerRequestRoutes;
