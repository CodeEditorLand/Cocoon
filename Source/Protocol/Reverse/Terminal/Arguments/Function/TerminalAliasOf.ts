/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalAliasOf.ts: TerminalAliasOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalAliasOf
 */

/** Builds the `ExtHost<Shape>$<method>` alias accepted alongside the wire name. */

export default (Shape: string, Method: string): string => {
	const Stripped = Method.startsWith("$") ? Method.slice(1) : Method;

	return `${Shape}$${Stripped}`;
};
