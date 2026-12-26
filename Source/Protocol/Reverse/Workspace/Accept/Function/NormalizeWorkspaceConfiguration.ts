/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/NormalizeWorkspaceConfiguration.ts: NormalizeWorkspaceConfiguration.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/NormalizeWorkspaceConfiguration
 */

import NormalizeWorkspaceURIValue from "./NormalizeWorkspaceURIValue.js";

/** Normalizes a workspace configuration URI (`null` when absent/invalid). */

export default (Value: any): any => {

	if (Value === null || Value === undefined || Value === "") return null;

	const Uri = NormalizeWorkspaceURIValue(Value);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		return null;
	}

	return Uri;
};
