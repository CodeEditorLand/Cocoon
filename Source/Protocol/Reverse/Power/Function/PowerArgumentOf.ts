/**
 * # Cocoon/Source/Protocol/Reverse/Power/Function/PowerArgumentOf.ts: PowerArgumentOf.
 *
 * @module Protocol/Reverse/Power/Function/PowerArgumentOf
 */

// ============================================================================
// Power events and logger level.
//
// ## Contract
//
// - Power notifications (verified against compiled
//   `vs/workbench/api/common/extHostPower.js`):
//   `ExtHostPower.$onDidSuspend()`, `$onDidResume()`,
//   `$onDidChangeOnBatteryPower(isOnBattery)`,
//   `$onDidChangeThermalState(state)`, `$onDidChangeSpeedLimit(limit)`,
//   `$onWillShutdown()`, `$onDidLockScreen()` and `$onDidUnlockScreen()`.
//   Every route accepts the vanilla bare name (`$onDid...`) and the
//   `ExtHostPower$onDid...` alias (Mountain's `MainThreadServices` sender
//   spelling), with a positional array, named object fields or a bare scalar
//   payload. `ExtHostPower` is the `ExtHostContext` proxy identifier.
//   Mountain's `MainThreadServices` power monitor sends the
//   `ExtHostPower$...` aliases for battery, thermal, lock/unlock and
//   suspend/resume; `Entry::Run` calls `NotifyWillShutdown` before graceful
//   shutdown (`ExtHostPower$onWillShutdown`), and `NotifySpeedLimit` is the
//   exposed `ExtHostPower$onDidChangeSpeedLimit` sender (no caller yet).
// - Logger level: `ExtHostLogLevelServiceShape.$setLogLevel(logLevel,
//   resource?)` (verified against compiled `extHostLoggerService.js`; the
//   workbench's `mainThreadLogService.js` calls it through
//   `ExtHostContext.ExtHostLogLevelServiceShape`). Routes `$setLogLevel`,
//   `ExtHostLoggerService$setLogLevel` and
//   `ExtHostLogLevelServiceShape$setLogLevel` accept `[logLevel]`,
//   `[logLevel, resource]`, `{ logLevel | level, resource }` or a bare number.
//   The level is the VS Code `LogLevel` enum (0 Off, 1 Trace, 2 Debug,
//   3 Info, 4 Warning, 5 Error) and an optional resource is normalized to URI
//   components for `URI.revive`. Mountain's `logger:setLogLevel` sends
//   `[level]` with no resource (the global level).
// ============================================================================

/** Reads one positional or named argument for a power/logger route. */

const Fn = function (
	Payload: any,

	Index: number,

	Key: string,
): any {

	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object") {
		if (Key in Payload) return Payload[Key];

		if (Array.isArray(Payload.arguments)) return Payload.arguments[Index];

		if (Array.isArray(Payload.args)) return Payload.args[Index];

		return undefined;
	}

	return Index === 0 ? Payload : undefined;
};

export default Fn;
