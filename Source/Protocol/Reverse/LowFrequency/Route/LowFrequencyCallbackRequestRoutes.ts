/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Route/LowFrequencyCallbackRequestRoutes.ts: LowFrequencyCallbackRequestRoutes.
 *
 * @module Protocol/Reverse/LowFrequency/Route/LowFrequencyCallbackRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import LowFrequencyArgumentOf from "../Function/LowFrequencyArgumentOf.js";

import LowFrequencyHandleOf from "../Function/LowFrequencyHandleOf.js";

import ResolveTaskArgsOf from "../Function/ResolveTaskArgsOf.js";

import ResolveVariablesArgsOf from "../Function/ResolveVariablesArgsOf.js";

/** Low-frequency ext-host request routes. */

const LowFrequencyCallbackRequestRoutes: Record<string, ReverseRoute> = {

	$findExecutable: CallRoute(
		"Request",

		"ExtHostTask",

		"$findExecutable",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "command"),

			LowFrequencyArgumentOf(Payload, 1, "cwd"),

			LowFrequencyArgumentOf(Payload, 2, "paths"),
		],
	),

	$jsonTasksSupported: CallRoute(
		"Request",

		"ExtHostTask",

		"$jsonTasksSupported",

		() => [],
	),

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

	ExtHostTask$findExecutable: CallRoute(
		"Request",

		"ExtHostTask",

		"$findExecutable",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "command"),

			LowFrequencyArgumentOf(Payload, 1, "cwd"),

			LowFrequencyArgumentOf(Payload, 2, "paths"),
		],
	),

	ExtHostTask$jsonTasksSupported: CallRoute(
		"Request",

		"ExtHostTask",

		"$jsonTasksSupported",

		() => [],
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

	ExtHostTaskService$findExecutable: CallRoute(
		"Request",

		"ExtHostTask",

		"$findExecutable",

		(Payload: any) => [
			LowFrequencyArgumentOf(Payload, 0, "command"),

			LowFrequencyArgumentOf(Payload, 1, "cwd"),

			LowFrequencyArgumentOf(Payload, 2, "paths"),
		],
	),

	ExtHostTaskService$jsonTasksSupported: CallRoute(
		"Request",

		"ExtHostTask",

		"$jsonTasksSupported",

		() => [],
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
