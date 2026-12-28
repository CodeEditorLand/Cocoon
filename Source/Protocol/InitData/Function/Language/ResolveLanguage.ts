/**
 * # Cocoon/Source/Protocol/InitData/Function/Language/ResolveLanguage.ts: resolves the UI language.
 *
 * @module Protocol/InitData/Function/Language/ResolveLanguage
 */

import { ResolveLanguage } from "@codeeditorland/common/Target/Function/ResolveLanguage.js";

import {
	ReadLanguage,
	ReadLCAll,
	ReadVSCodeNLSConfiguration,
	ReadVSLanguage,
} from "@codeeditorland/common/Generated/EnvironmentRegistry.js";

/** Resolves the UI language through the shared Common resolver; this host supplies the environment candidates. */
export default (Configured?: unknown): string => {

	const NLS = ReadVSCodeNLSConfiguration();

	const Vslang = ReadVSLanguage();

	const LcAll = ReadLCAll();

	const Lang = ReadLanguage();

	return ResolveLanguage(
		Configured,

		{
			LANG: Lang,

			LC_ALL: LcAll,

			VSCODE_NLS_CONFIG: NLS,

			VSLANG: Vslang,
		},
	);
};
