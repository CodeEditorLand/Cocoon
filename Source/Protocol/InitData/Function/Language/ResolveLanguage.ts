/**
 * # Cocoon/Source/Protocol/InitData/Function/Language/ResolveLanguage.ts: resolves the UI language.
 *
 * @module Protocol/InitData/Function/Language/ResolveLanguage
 */

import NormalizeLanguage from "./NormalizeLanguage.js";

/** Resolves the UI language; mirrors Mountain's `EnvironmentProvider::ResolveLanguage`. */
export default (Configured?: unknown): string => {

	if (typeof Configured === "string" && Configured.trim().length > 0) {
		return NormalizeLanguage(Configured);
	}

	const Nls = process.env["VSCODE_NLS_CONFIG"];

	if (Nls) {
		try {
			const Parsed = JSON.parse(Nls);

			for (const Key of ["resolvedLanguage", "userLocale", "locale"]) {
				const Value = Parsed?.[Key];

				if (typeof Value === "string" && Value.trim().length > 0) {
					return NormalizeLanguage(Value);
				}
			}
		} catch {}
	}

	const Vslang = process.env["VSLANG"];

	if (typeof Vslang === "string" && Vslang.trim().length > 0) {
		return NormalizeLanguage(Vslang);
	}

	const LcAll = process.env["LC_ALL"];

	if (typeof LcAll === "string" && LcAll.trim().length > 0) {
		return NormalizeLanguage(LcAll);
	}

	const Lang = process.env["LANG"];

	if (typeof Lang === "string" && Lang.trim().length > 0) {
		return NormalizeLanguage(Lang);
	}

	return "en";
};
