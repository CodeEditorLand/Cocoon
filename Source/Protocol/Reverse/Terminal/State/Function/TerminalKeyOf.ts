/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/TerminalKeyOf.ts: TerminalKeyOf.
 *
 * @module Protocol/Reverse/Terminal/State/Function/TerminalKeyOf
 */

/** Stable map key for one terminal id. */

export default (ID: string | number): string => {

	return String(ID);
};
