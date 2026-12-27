/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/WorkspaceURIKey.ts: WorkspaceURIKey.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/WorkspaceURIKey
 */

import { NormalizeURI } from "../../../../InitData.js";

import StableConfigurationJSON from "../../../Configuration/Function/StableConfigurationJSON.js";

/** Canonical URI key for workspace comparison (all URI components). */

export default (Value: any): string => {
	const URI = NormalizeURI(Value);

	if (!URI || typeof URI !== "object") return "";

	return StableConfigurationJSON({
		authority: URI.authority ?? "",

		fragment: URI.fragment ?? "",

		path: URI.path ?? "",

		query: URI.query ?? "",

		scheme: URI.scheme ?? "",
	});
};
