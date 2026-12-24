/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDtosOf.ts: BreakpointDtosOf.
 *
 * @module Protocol/Reverse/Debug/Breakpoint/Function/BreakpointDtosOf
 */

import BreakpointDtoOf from "./BreakpointDtoOf.js";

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
				const Dto = BreakpointDtoOf({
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

		const Dto = BreakpointDtoOf(Each);

		if (Dto) Out.push(Dto);
	}

	return Out;
};
