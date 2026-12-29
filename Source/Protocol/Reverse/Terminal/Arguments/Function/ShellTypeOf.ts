/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/ShellTypeOf.ts: ShellTypeOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/ShellTypeOf
 */

import { TerminalShellTypeValues } from "@codeeditorland/common/Generated/TerminalRegistry/Constants.js";

/** Normalizes a shell type name or enum value to `TerminalShellType`. */

export default (Value: any): number | undefined => {
	if (typeof Value === "number" && Number.isFinite(Value)) return Value;

	if (typeof Value === "string") {
		const Trimmed = Value.trim();

		if (/^\d+$/.test(Trimmed)) return Number(Trimmed);

		const Key = Trimmed.replace(/[\s_-]/g, "").toLowerCase();

		if (Key.length > 0 && TerminalShellTypeValues[Key] !== undefined) {
			return TerminalShellTypeValues[Key];
		}
	}

	return undefined;
};
