/**
 * # Cocoon/Source/Protocol/InitData/Function/Language/ResolveLanguage.ts: resolves the UI language.
 *
 * @module Protocol/InitData/Function/Language/ResolveLanguage
 */

import {
	ReadLanguage,
	ReadLCAll,
	ReadVSLanguage,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/OS.js";

import { ReadVSCodeNLSConfiguration } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import { ResolveLanguage } from "@codeeditorland/common/Target/Function/ResolveLanguage.js";

/** Resolves the UI language through the shared Common resolver; this host supplies the environment candidates. */
export default (Configured?: unknown): string => {

	const NLS = ReadVSCodeNLSConfiguration();

	const Vslang = ReadVSLanguage();

	const LcAll = ReadLCAll();

	return ResolveLanguage(
		Configured,

		{
			LANG: ReadLanguage(),

			LC_ALL: LcAll,

			VSCODE_NLS_CONFIG: NLS,

			VSLANG: Vslang,
		},
	);
};
