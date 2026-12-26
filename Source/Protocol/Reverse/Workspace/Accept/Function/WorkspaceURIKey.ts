/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/WorkspaceURIKey.ts: WorkspaceURIKey.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/WorkspaceURIKey
 */

import { NormalizeURI } from "../../../../InitData.js";

import StableConfigurationJSON from "../../../Configuration/Function/StableConfigurationJSON.js";

/** Canonical URI key for workspace comparison (all URI components). */

export default (Value: any): string => {

	const Uri = NormalizeURI(Value);

	if (!Uri || typeof Uri !== "object") return "";

	return StableConfigurationJSON({
		authority: Uri.authority ?? "",

		fragment: Uri.fragment ?? "",

		path: Uri.path ?? "",

		query: Uri.query ?? "",

		scheme: Uri.scheme ?? "",
	});
};
