/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Accept/Function/NormalizeWorkspaceURIValue.ts: NormalizeWorkspaceURIValue.
 *
 * @module Protocol/Reverse/Workspace/Accept/Function/NormalizeWorkspaceURIValue
 */

import { NormalizeURI } from "../../../../InitData.js";

/**
 * Normalizes a workspace URI value: URI components, URI strings, and raw
 * filesystem path strings (POSIX absolute or Windows drive paths, which
 * Mountain's `WorkspaceWire` configuration can carry) all become URI
 * component records.
 */

export default (Value: any): any => {

	if (typeof Value === "string" && Value.length > 0) {
		const Trimmed = Value.trim();

		const IsWindowsPath = /^[A-Za-z]:[\\/]/.test(Trimmed);

		const IsPosixPath =
			Trimmed.startsWith("/") && !Trimmed.startsWith("//");

		const HasScheme = /^[A-Za-z][A-Za-z0-9+.-]*:/.test(Trimmed);

		if (IsWindowsPath) {
			const Slashed = Trimmed.replace(/\\/g, "/");

			return {
				authority: "",

				fragment: "",

				path: Slashed.startsWith("/") ? Slashed : `/${Slashed}`,

				query: "",

				scheme: "file",
			};
		}

		if (IsPosixPath && !HasScheme) {
			return {
				authority: "",

				fragment: "",

				path: Trimmed,

				query: "",

				scheme: "file",
			};
		}
	}

	return NormalizeURI(Value);
};
