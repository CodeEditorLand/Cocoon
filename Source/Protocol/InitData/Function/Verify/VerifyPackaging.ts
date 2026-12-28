/**
 * # Cocoon/Source/Protocol/InitData/Function/Verify/VerifyPackaging.ts: refuses a non-ESM Rest tree or a `main` outside `out/`.
 *
 * @module Protocol/InitData/Function/Verify/VerifyPackaging
 */

import path from "node:path";

import ReadJSON from "../Product/ReadJSON.js";

/** Refuses a non-ESM Rest tree or a `main` outside `out/`. */
export default (Out: string): void => {

	for (const Candidate of [
		path.join(Out, "package.json"),

		path.resolve(Out, "../package.json"),
	]) {
		const Parsed = ReadJSON(Candidate);

		if (!Parsed) continue;

		if (Parsed.type !== "module") {
			throw new Error(
				`Cocoon:Packaging:Esm:${Candidate}:type=${String(Parsed.type)}`,
			);
		}

		if (
			typeof Parsed.main === "string" &&
			Parsed.main.length > 0 &&
			!/^\.?\/?out\//.test(Parsed.main)
		) {
			throw new Error(
				`Cocoon:Packaging:Main:${Candidate}:${Parsed.main}`,
			);
		}

		return;
	}
};
