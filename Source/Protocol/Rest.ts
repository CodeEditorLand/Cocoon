/**
 * # Cocoon/Source/Protocol/Rest.ts: Rest output resolution boundary.
 *
 * @module Protocol/Rest
 *
 * ## Contract
 *
 * - `Entry` is the relative extension-host entry every candidate must contain
 *   (`vs/workbench/api/node/extensionHostProcess.js`).
 * - `ResolveOut() -> string`: returns the first candidate holding `Entry` from
 *   `LAND_VSCODE_OUT`, the resolved `@codeeditorland/rest` package, and the
 *   relative `Rest/Target/Microsoft/VSCode/out` / `Static/Application` paths.
 * - Refuses a missing Rest output with `Rest output not found; set
 *   LAND_VSCODE_OUT` and the tried candidates (mechanism: `throw new Error`).
 * - `MUST` prefer an explicit `LAND_VSCODE_OUT` over every derived candidate.
 *
 * ## Limits
 *
 * - Does not verify the output is a complete Rest build beyond `Entry`.
 * - Resolves `@codeeditorland/rest` from this module's URL, not the caller's.
 */

import fs from "node:fs";

import { createRequire } from "node:module";

import path from "node:path";

import { fileURLToPath } from "node:url";

const Here = path.dirname(fileURLToPath(import.meta.url));

/** Relative extension-host entry a Rest output must contain. */
export const Entry = "vs/workbench/api/node/extensionHostProcess.js";

/** Returns the first candidate containing `Entry`, or throws. */
export function ResolveOut(): string {

	const Candidates: string[] = [];

	if (process.env["LAND_VSCODE_OUT"]) {
		Candidates.push(process.env["LAND_VSCODE_OUT"]);
	}

	// The workspace package is the normal resolution: `@codeeditorland/rest`
	// is a Cocoon dependency and its compiled tree lives under `Target/`.
	try {
		const Require = createRequire(import.meta.url);

		const RestRoot = path.dirname(
			Require.resolve("@codeeditorland/rest/package.json"),
		);

		Candidates.push(path.join(RestRoot, "Target/Microsoft/VSCode/out"));
	} catch {}

	Candidates.push(
		path.resolve(process.cwd(), "Rest/Target/Microsoft/VSCode/out"),

		path.resolve(process.cwd(), "../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(process.cwd(), "Static/Application"),

		path.resolve(Here, "../../../../../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(Here, "../../../../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(Here, "../../../../../Static/Application"),
	);

	for (const Candidate of Candidates) {
		if (fs.existsSync(path.join(Candidate, Entry))) {
			return Candidate;
		}
	}

	throw new Error(
		`Rest output not found; set LAND_VSCODE_OUT. Tried:\n${Candidates.join("\n")}`,
	);
}
