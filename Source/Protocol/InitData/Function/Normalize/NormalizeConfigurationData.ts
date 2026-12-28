/**
 * # Cocoon/Source/Protocol/InitData/Function/Normalize/NormalizeConfigurationData.ts: normalizes a vanilla IConfigurationInitData payload.
 *
 * @module Protocol/InitData/Function/Normalize/NormalizeConfigurationData
 */

import { NormalizeURIComponents as NormalizeURI } from "@codeeditorland/common/Target/Function/NormalizeURIKey.js";

import NormalizeConfigurationModel from "./NormalizeConfigurationModel.js";

/** Normalizes a vanilla `IConfigurationInitData` payload. */
export default (Data: any): any => {

	const Out: any =
		Data && typeof Data === "object" && !Array.isArray(Data)

			? { ...Data }

			: {};

	for (const Scope of [
		"defaults",

		"policy",

		"application",

		"userLocal",

		"userRemote",

		"workspace",
	]) {
		Out[Scope] = NormalizeConfigurationModel(Out[Scope]);
	}

	const Folders: any[] = [];

	if (Array.isArray(Out.folders)) {
		for (const Entry of Out.folders) {
			if (!Array.isArray(Entry) || Entry.length < 2) continue;

			Folders.push([
				NormalizeURI(Entry[0]),

				NormalizeConfigurationModel(Entry[1]),
			]);
		}
	}

	Out.folders = Folders;

	if (!Array.isArray(Out.configurationScopes)) {
		Out.configurationScopes = [];
	}

	return Out;
};
