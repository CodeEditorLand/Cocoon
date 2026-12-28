/**
 * # Cocoon/Source/Protocol/MainContext/Function/FailureMessage.ts: extracts a message from a thrown value.
 *
 * @module Protocol/MainContext/Function/FailureMessage
 */

/** Extracts a human-readable message from a thrown value. */
export default (Failure: unknown): string => {

	return Failure instanceof Error ? Failure.message : String(Failure);
};
