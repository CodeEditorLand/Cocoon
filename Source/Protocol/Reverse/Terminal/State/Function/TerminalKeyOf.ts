/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/TerminalKeyOf.ts: TerminalKeyOf.
 *
 * @module Protocol/Reverse/Terminal/State/Function/TerminalKeyOf
 */

/** Stable map key for one terminal id. */

export default (Id: string | number): string => {
	return String(Id);
};
