/**
 * # Cocoon/Source/Protocol/MainContext/Function/ExtensionDescriptionOf.ts: finds one extension description.
 *
 * @module Protocol/MainContext/Function/ExtensionDescriptionOf
 */

import State from "../Value/State.js";

/** Finds one extension description by identifier value (case-insensitive). */
export default (ExtensionID: any): any => {

	const ID = String(
		ExtensionID?.value ?? ExtensionID?.Value ?? ExtensionID ?? "",
	).toLowerCase();

	if (!ID || !Array.isArray(State.ExtensionDescriptions)) return undefined;

	return State.ExtensionDescriptions.find((Extension: any) => {
		return (
			String(
				Extension?.identifier?.value ??
					Extension?.identifier?.Value ??
					Extension?.id ??
					"",
			).toLowerCase() === ID
		);
	});
};
