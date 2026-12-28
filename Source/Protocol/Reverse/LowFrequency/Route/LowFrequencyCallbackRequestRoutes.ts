/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Route/LowFrequencyCallbackRequestRoutes.ts: LowFrequencyCallbackRequestRoutes.
 *
 * @module Protocol/Reverse/LowFrequency/Route/LowFrequencyCallbackRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import CreateGeneratedRoutes from "../../Core/Dispatch/Function/CreateGeneratedRoutes.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import LowFrequencyArgumentOf from "../Function/LowFrequencyArgumentOf.js";

import LowFrequencyHandleOf from "../Function/LowFrequencyHandleOf.js";

import ResolveTaskArgsOf from "../Function/ResolveTaskArgsOf.js";

import ResolveVariablesArgsOf from "../Function/ResolveVariablesArgsOf.js";

/** Low-frequency ext-host request routes. */

const LowFrequencyCallbackRequestRoutes: Record<string, ReverseRoute> = {
	...CreateGeneratedRoutes("Request", [
		"$findExecutable",

		"$jsonTasksSupported",

		"ExtHostTask$findExecutable",

		"ExtHostTask$jsonTasksSupported",

		"ExtHostTaskService$findExecutable",

		"ExtHostTaskService$jsonTasksSupported",
	]),

	$provideCanonicalUri: CallRoute(
		"Request",

		"ExtHostWorkspace",

		"$provideCanonicalUri",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "uri") ?? Payload,

			LowFrequencyArgumentOf(Payload, 1, "targetScheme") ??
				LowFrequencyArgumentOf(Payload, 1, "scheme"),

			CancellationTokenStub,
		],
	),

	$provideShare: CallRoute(
		"Request",

		"ExtHostShare",

		"$provideShare",

		(Payload: any) => [
			LowFrequencyHandleOf(LowFrequencyArgumentOf(Payload, 0, "handle")),

			LowFrequencyArgumentOf(Payload, 1, "shareableItem") ??
				LowFrequencyArgumentOf(Payload, 1, "item"),

			CancellationTokenStub,
		],
	),

	$resolveTask: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveTask",

		(Payload: any) => ResolveTaskArgsOf(Payload),
	),

	$resolveVariables: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveVariables",

		(Payload: any) => ResolveVariablesArgsOf(Payload),
	),

	ExtHostShare$provideShare: CallRoute(
		"Request",

		"ExtHostShare",

		"$provideShare",

		(Payload: any) => [
			LowFrequencyHandleOf(LowFrequencyArgumentOf(Payload, 0, "handle")),

			LowFrequencyArgumentOf(Payload, 1, "shareableItem") ??
				LowFrequencyArgumentOf(Payload, 1, "item"),

			CancellationTokenStub,
		],
	),

	ExtHostTask$resolveTask: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveTask",

		(Payload: any) => ResolveTaskArgsOf(Payload),
	),

	ExtHostTask$resolveVariables: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveVariables",

		(Payload: any) => ResolveVariablesArgsOf(Payload),
	),

	ExtHostTaskService$resolveTask: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveTask",

		(Payload: any) => ResolveTaskArgsOf(Payload),
	),

	ExtHostTaskService$resolveVariables: CallRoute(
		"Request",

		"ExtHostTask",

		"$resolveVariables",

		(Payload: any) => ResolveVariablesArgsOf(Payload),
	),

	ExtHostWorkspace$provideCanonicalUri: CallRoute(
		"Request",

		"ExtHostWorkspace",

		"$provideCanonicalUri",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "uri") ?? Payload,

			LowFrequencyArgumentOf(Payload, 1, "targetScheme") ??
				LowFrequencyArgumentOf(Payload, 1, "scheme"),

			CancellationTokenStub,
		],
	),
};

export default LowFrequencyCallbackRequestRoutes;
