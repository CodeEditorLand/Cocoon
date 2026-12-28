/**
 * # Cocoon/Source/Protocol/Reverse/Testing/TestRunner/Function/TestRunnerBufferOf.ts: TestRunnerBufferOf.
 *
 * @module Protocol/Reverse/Testing/TestRunner/Function/TestRunnerBufferOf
 */

/** Reads the buffer argument of a `$test_up` payload. */

export default (Payload: any): any => {

	if (Array.isArray(Payload)) {
		return Payload[0];
	}

	if (Payload && typeof Payload === "object") {
		return (
			Payload.b ??
			Payload.buffer ??
			Payload.data ??
			Payload.bytes ??
			Payload.value ??
			Payload
		);
	}

	return Payload;
};
