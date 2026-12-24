/**
 * # Cocoon/Source/Protocol/MainContext/Function/ExtensionDescriptionOf.ts: finds one extension description.
 *
 * @module Protocol/MainContext/Function/ExtensionDescriptionOf
 */

import State from "../Value/State.js";

/** Finds one extension description by identifier value (case-insensitive). */
export default (ExtensionId: any): any => {
	const Id = String(
		ExtensionId?.value ?? ExtensionId?.Value ?? ExtensionId ?? "",
	).toLowerCase();

	if (!Id || !Array.isArray(State.ExtensionDescriptions)) return undefined;

	return State.ExtensionDescriptions.find((Extension: any) => {
		const Value = String(
			Extension?.identifier?.value ??
				Extension?.identifier?.Value ??
				Extension?.id ??
				"",
		).toLowerCase();

		return Value === Id;
	});
};
