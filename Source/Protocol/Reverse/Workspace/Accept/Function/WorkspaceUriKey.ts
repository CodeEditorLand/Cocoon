/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/WorkspaceUriKey.ts: WorkspaceUriKey.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/WorkspaceUriKey
 */

import { NormalizeUri } from "../../../../InitData.js";

import StableConfigurationJson from "../../../Configuration/Function/StableConfigurationJson.js";

/** Canonical URI key for workspace comparison (all URI components). */

export default (Value: any): string => {
	const Uri = NormalizeUri(Value);

	if (!Uri || typeof Uri !== "object") return "";

	return StableConfigurationJson({
		authority: Uri.authority ?? "",

		fragment: Uri.fragment ?? "",

		path: Uri.path ?? "",

		query: Uri.query ?? "",

		scheme: Uri.scheme ?? "",
	});
};
