/**
 * # Cocoon/Test/Support/Observed/Function/ShapeOf.ts: resolves a port name to a known shape.
 *
 * @module Test/Support/Observed/Function/ShapeOf
 */

import Aliases from "../Value/Aliases.js";

/** Resolves a port name to a known shape, or `null` when unresolved. */
export default (Name: string, Known: Set<string>): string | null => {

	const Alias = Aliases[Name];

	if (Alias !== undefined && Known.has(Alias)) return Alias;

	if (Known.has(Name)) return Name;

	if (Known.has(`${Name}Shape`)) return `${Name}Shape`;

	const Match = /^(.*?)(\d+)$/.exec(Name);

	if (Match && Known.has(`${Match[1]}Shape${Match[2]}`)) {
		return `${Match[1]}Shape${Match[2]}`;
	}

	return null;
};
