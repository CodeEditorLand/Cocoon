/**
 * # Cocoon/Source/Protocol/Reverse/Power/Route/PowerNotificationRoutes.ts: PowerNotificationRoutes.
 *
 * @module Protocol/Reverse/Power/Route/PowerNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import PowerBooleanOf from "../Function/PowerBooleanOf.js";

import PowerNumberArgOf from "../Function/PowerNumberArgOf.js";

import PowerStateOf from "../Function/PowerStateOf.js";

import SetLogLevelArgsOf from "../Function/SetLogLevelArgsOf.js";

/** Power-event and logger-level notification routes. */

const PowerNotificationRoutes: Record<string, ReverseRoute> = {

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

	$onDidLockScreen: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidLockScreen",

		() => [],
	),

	$onDidResume: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidResume",

		() => [],
	),

	$onDidSuspend: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidSuspend",

		() => [],
	),

	$onDidUnlockScreen: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidUnlockScreen",

		() => [],
	),

	$onWillShutdown: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onWillShutdown",

		() => [],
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

	ExtHostPower$onDidLockScreen: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidLockScreen",

		() => [],
	),

	ExtHostPower$onDidResume: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidResume",

		() => [],
	),

	ExtHostPower$onDidSuspend: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidSuspend",

		() => [],
	),

	ExtHostPower$onDidUnlockScreen: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onDidUnlockScreen",

		() => [],
	),

	ExtHostPower$onWillShutdown: CallRoute(
		"Notification",

		"ExtHostPower",

		"$onWillShutdown",

		() => [],
	),
};

export default PowerNotificationRoutes;
