/**
 * # Cocoon/Source/Protocol/Rest/Function/ResolveOut.ts: resolves the Rest output root.
 *
 * @module Protocol/Rest/Function/ResolveOut
 */

import fs from "node:fs";

import { createRequire } from "node:module";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { ReadLandVSCodeOut } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import Entry from "../Value/Entry.js";

// Preserve the original module-relative base (`Source/Protocol`) so the
// candidate paths below stay byte-identical after the move into `Rest/Function`.
const Here = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),

	"../..",
);

/** Returns the first candidate containing `Entry`, or throws. */
export default (): string => {
	const Candidates: string[] = [];

	const Explicit = ReadLandVSCodeOut();

	if (Explicit) {
		Candidates.push(Explicit);
	}

	// The workspace package is the normal resolution: `@codeeditorland/rest`
	// is a Cocoon dependency and its compiled tree lives under `Target/`.
	try {
		const RestRoot = path.dirname(
			createRequire(import.meta.url).resolve(
				"@codeeditorland/rest/package.json",
			),
		);

		Candidates.push(path.join(RestRoot, "Target/Microsoft/VSCode/out"));
	} catch {
		/* swallow-policy: justified expected path probe fallback */
	}

	Candidates.push(
		path.resolve(process.cwd(), "Rest/Target/Microsoft/VSCode/out"),

		path.resolve(process.cwd(), "../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(process.cwd(), "Static/Application"),

		path.resolve(Here, "../../../../../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(Here, "../../../../Rest/Target/Microsoft/VSCode/out"),

		path.resolve(Here, "../../../../../Static/Application"),

		// Packaged layout: `Main.js` is bundled at
		// `<app>/Cocoon/Target/Bootstrap/Implementation/Cocoon/Main.js`, so
		// `Here` is `<app>/Cocoon/Target` and the workbench tree is two levels
		// up at `<app>/Static/Application` (with `Rest/Target/...` beside it
		// for a dev tree).
		path.resolve(Here, "../../Static/Application"),

		path.resolve(Here, "../../Rest/Target/Microsoft/VSCode/out"),
	);

	for (const Candidate of Candidates) {
		if (fs.existsSync(path.join(Candidate, Entry))) {
			return Candidate;
		}
	}

	throw new Error(
		`Rest output not found; set LAND_VSCODE_OUT. Tried:\n${Candidates.join("\n")}`,
	);
};
