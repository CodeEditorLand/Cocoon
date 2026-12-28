/**
 * # Cocoon/Source/Protocol/Reverse/Testing/TestRunner/Function/TestRunnerScalarOf.ts: TestRunnerScalarOf.
 *
 * @module Protocol/Reverse/Testing/TestRunner/Function/TestRunnerScalarOf
 */

// ===== End editor-inset reverse callbacks =====

// ===== Extension test-runner methods ($extensionTestsExecute / $test_*) (append-only) =====
//
// Adds the request routes for the extension-host test-runner methods the
// compiled `mainThreadExtensionService.js` reaches through its
// `ExtensionHostProxy` wrapper (`this._actual.$<method>`). Verified against
// the compiled `extHostExtensionService.js`:
//   - `$extensionTestsExecute(): Promise<number>` ->
//     `ExtHostExtensionService.$extensionTestsExecute()` (runs the configured
//     extension test runner and resolves with its failure count).
//   - `$test_latency(n: number): Promise<number>` -> `$test_latency(n)`.
//   - `$test_up(b: VSBuffer): Promise<number>` -> `$test_up(VSBuffer(bytes))`;
//     the wire payload is a base64 string, byte array or buffer record and the
//     reply is the byte length.
//   - `$test_down(size: number): Promise<VSBuffer>` -> `$test_down(size)`;
//     the reply is encoded as `{ buffer: "<base64>" }` like other binary
//     reverse replies.
//
// The other `_actual.$*` calls in `mainThreadExtensionService.js`
// (`$resolveAuthority`, `$getCanonicalURI`, `$startExtensionHost`,
// `$setRemoteEnvironment`) stay workbench-only: Mountain has no sender for
// them, Cocoon's `Drive` starts the extension host itself, and the browser
// ext host has no `$setRemoteEnvironment` method (it exists only in the
// node/worker ext-host builds). `$updateRemoteConnectionData` is a workbench
// callback already allowlisted in `ReverseAudit.test.ts`.
//
// Limits: the routes are request/response only; they do not start or stop a
// test run. `$extensionTestsExecute` rejects when the ext host has no
// `extensionDevelopmentLocationURI` / `extensionTestsLocationURI` in its init
// data or when the test runner module has no `run` function, exactly as the
// compiled ext host does. `$test_up` requires a decodable base64/byte payload
// and throws `Cocoon:Reverse:MissingContent:$test_up` otherwise.

/** Reads the scalar argument of a test-runner payload. */

export default (Payload: any, Key: string): number => {

	let Raw: any = Payload;

	if (Array.isArray(Payload)) {
		Raw = Payload[0];
	} else if (Payload && typeof Payload === "object") {
		Raw = Payload[Key] ?? Payload.n ?? Payload.size ?? Payload.value ?? 0;
	}

	const Value = typeof Raw === "number" ? Raw : Number(Raw);

	if (!Number.isFinite(Value)) return 0;

	return Math.max(0, Math.floor(Value));
};
