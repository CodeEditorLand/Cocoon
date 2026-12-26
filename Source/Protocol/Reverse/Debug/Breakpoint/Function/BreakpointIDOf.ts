/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Breakpoint/Function/BreakpointIDOf.ts: BreakpointIDOf.
 *
 * @module Protocol/Reverse/Debug/Breakpoint/Function/BreakpointIDOf
 */

// =========================================================================
// Reverse coverage: debug breakpoint deltas.
//
// Mountain's `$onDidChangeBreakpoints` (fanned back by Vine/Mountain
// `DebugLifecycle` for `debug.addBreakpoints` / `debug.removeBreakpoints`)
// carries `{ added, changed, removed }` with either workbench breakpoint
// records (`uri` + 1-based `lineNumber`/`column`, `name`, `dataId`) or vanilla
// ext-host DTOs. Vanilla `ExtHostDebugService.$acceptBreakpointsDelta`
// expects `IBreakpointDTO` records (`type: "source" | "function" | "data"`,
// `id`, 0-based `line`/`character`, `uri` components) and removed ids.
// =========================================================================

/** Extracts one breakpoint id (string, number or `{ id }`). */

export default (Raw: any): string | undefined => {

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	if (Raw && typeof Raw === "object") {
		const ID = Raw.id ?? Raw.Id;

		if (typeof ID === "string" && ID.length > 0) return ID;

		if (typeof ID === "number" && Number.isFinite(ID)) return String(ID);
	}

	return undefined;
};
