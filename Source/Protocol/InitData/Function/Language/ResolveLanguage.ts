/**
 * # Cocoon/Source/Protocol/InitData/Function/Language/ResolveLanguage.ts: resolves the UI language.
 *
 * @module Protocol/InitData/Function/Language/ResolveLanguage
 */

import { ResolveLanguage } from "@codeeditorland/common/Target/Function/ResolveLanguage.js";

/** Resolves the UI language through the shared Common resolver; this host supplies the environment candidates. */
export default (Configured?: unknown): string => {
	const NLS = process.env["VSCODE_NLS_CONFIG"];

	const Vslang = process.env["VSLANG"];

	const LcAll = process.env["LC_ALL"];

	const Lang = process.env["LANG"];

	return ResolveLanguage(
		Configured,

		{
			VSCODE_NLS_CONFIG: NLS,

			VSLANG: Vslang,

			LC_ALL: LcAll,

			LANG: Lang,
		},
	);
};
