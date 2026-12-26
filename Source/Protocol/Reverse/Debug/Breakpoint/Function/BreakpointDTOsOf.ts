/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDTOsOf.ts: BreakpointDTOsOf.
 *
 * @module Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDTOsOf
 */

import BreakpointDTOOf from "./BreakpointDTOOf.js";

/** Normalizes a breakpoint list, expanding `sourceMulti` entries. */

export default (Value: any): any[] => {

	const List = Array.isArray(Value) ? Value : Value ? [Value] : [];

	const Out: any[] = [];

	for (const Each of List) {
		if (
			Each &&
			typeof Each === "object" &&
			Array.isArray(Each.lines) &&
			(Each.type === "sourceMulti" || Each.uri !== undefined)
		) {
			for (const Line of Each.lines) {
				const Dto = BreakpointDTOOf({
					...Line,

					type: "source",

					uri:
						Line?.uri ??
						Line?.resource ??
						Each.uri ??
						Each.resource,
				});

				if (Dto) Out.push(Dto);
			}

			continue;
		}

		const Dto = BreakpointDTOOf(Each);

		if (Dto) Out.push(Dto);
	}

	return Out;
};
