/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/NormalizeWorkspaceConfiguration.ts: NormalizeWorkspaceConfiguration.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/NormalizeWorkspaceConfiguration
 */

import NormalizeWorkspaceURIValue from "./NormalizeWorkspaceURIValue.js";

/** Normalizes a workspace configuration URI (`null` when absent/invalid). */

export default (Value: any): any => {

	if (Value === null || Value === undefined || Value === "") return null;

	const URI = NormalizeWorkspaceURIValue(Value);

	if (
		!URI ||
		typeof URI !== "object" ||
		typeof URI.scheme !== "string" ||
		typeof URI.path !== "string"
	) {
		return null;
	}

	return URI;
};
