/**
 * # Cocoon/Source/Protocol/Reverse/TaskFlow/Function/TaskFlowFailureText.ts: TaskFlowFailureText.
 *
 * @module Protocol/Reverse/TaskFlow/Function/TaskFlowFailureText
 */

/** Normalizes one error-like failure into a short detail string. */

export default (Failure: unknown): string => {

	if (Failure instanceof Error) return Failure.message;

	return String(Failure ?? "unknown");
};
