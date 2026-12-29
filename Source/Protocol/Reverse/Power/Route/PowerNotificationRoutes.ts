/**
 * # Cocoon/Source/Protocol/Reverse/Power/Route/PowerNotificationRoutes.ts: PowerNotificationRoutes.
 *
 * @module Protocol/Reverse/Power/Route/PowerNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import CreateGeneratedRoutes from "../../Core/Dispatch/Function/CreateGeneratedRoutes.js";

import PowerBooleanOf from "../Function/PowerBooleanOf.js";

import PowerNumberArgOf from "../Function/PowerNumberArgOf.js";

import PowerStateOf from "../Function/PowerStateOf.js";

import SetLogLevelArgsOf from "../Function/SetLogLevelArgsOf.js";

/** Power-event and logger-level notification routes. */

const PowerNotificationRoutes: Record<string, ReverseRoute> = {
	...CreateGeneratedRoutes("Notification", [
		"$onDidLockScreen",

		"$onDidResume",

		"$onDidSuspend",

		"$onDidUnlockScreen",

		"$onWillShutdown",

		"ExtHostPower$onDidLockScreen",

		"ExtHostPower$onDidResume",

		"ExtHostPower$onDidSuspend",

		"ExtHostPower$onDidUnlockScreen",

		"ExtHostPower$onWillShutdown",
	]),

	$onDidChangeOnBatteryPower: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeOnBatteryPower",

		(Payload: any) => [PowerBooleanOf(Payload, "isOnBattery")],
	),

	$onDidChangeSpeedLimit: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeSpeedLimit",

		(Payload: any) => [PowerNumberArgOf(Payload, "limit")],
	),

	$onDidChangeThermalState: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeThermalState",

		(Payload: any) => [PowerStateOf(Payload)],
	),

	$setLogLevel: CallRoute(
		"Notification",

		"ExtHostLogLevelServiceShape",

		"$setLogLevel",

		(Payload: any) => SetLogLevelArgsOf(Payload),
	),

	ExtHostLogLevelServiceShape$setLogLevel: CallRoute(
		"Notification",

		"ExtHostLogLevelServiceShape",

		"$setLogLevel",

		(Payload: any) => SetLogLevelArgsOf(Payload),
	),

	ExtHostLoggerService$setLogLevel: CallRoute(
		"Notification",

		"ExtHostLogLevelServiceShape",

		"$setLogLevel",

		(Payload: any) => SetLogLevelArgsOf(Payload),
	),

	ExtHostPower$onDidChangeOnBatteryPower: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeOnBatteryPower",

		(Payload: any) => [PowerBooleanOf(Payload, "isOnBattery")],
	),

	ExtHostPower$onDidChangeSpeedLimit: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeSpeedLimit",

		(Payload: any) => [PowerNumberArgOf(Payload, "limit")],
	),

	ExtHostPower$onDidChangeThermalState: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidChangeThermalState",

		(Payload: any) => [PowerStateOf(Payload)],
	),
};

export default PowerNotificationRoutes;
