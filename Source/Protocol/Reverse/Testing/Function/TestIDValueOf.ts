/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/TestIDValueOf.ts: TestIDValueOf.
 *
 * @module Protocol/Reverse/Testing/Function/TestIDValueOf
 */

/** Normalizes one test id value (string, number or `{ id }`). */

export default (Each: any): string => {

	if (typeof Each === "string") return Each;

	if (typeof Each === "number" && Number.isFinite(Each)) {
		return String(Each);
	}

	if (Each && typeof Each === "object" && typeof Each.id === "string") {
		return Each.id;
	}

	return String(Each ?? "");
};
