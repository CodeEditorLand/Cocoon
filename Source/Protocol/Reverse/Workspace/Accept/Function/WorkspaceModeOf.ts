/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/WorkspaceModeOf.ts: WorkspaceModeOf.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/WorkspaceModeOf
 */

/** Coerces a wire workbench mode to a positive number, else `Fallback`. */

export default (Raw: any, Fallback: number): number => {

	if (typeof Raw === "number" && Number.isFinite(Raw) && Raw > 0) {
		return Raw;
	}

	if (typeof Raw === "string" && /^\d+$/.test(Raw.trim())) {
		const Parsed = Number(Raw.trim());

		if (Number.isFinite(Parsed) && Parsed > 0) return Parsed;
	}

	return Fallback;
};
