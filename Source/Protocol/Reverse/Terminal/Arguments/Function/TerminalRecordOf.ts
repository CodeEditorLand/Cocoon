/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalRecordOf.ts: TerminalRecordOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalRecordOf
 */

/** Unwraps Mountain's `[record]` or bare record for terminal payloads. */

export default (Payload: any): any => {

	if (Array.isArray(Payload) && Payload.length > 0) {
		return Payload[0];
	}

	return Payload;
};
