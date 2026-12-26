/**
 * # Cocoon/Source/Protocol/InitData/Function/URI/NormalizeURI.ts: converts a URI string or component record into URI components.
 *
 * @module Protocol/InitData/Function/URI/NormalizeURI
 */

/** Converts a URI string or component record into URI components. */
export default function NormalizeURI(Value: any): any {

	if (Value === null || Value === undefined) return Value;

	if (
		typeof Value === "object" &&
		typeof Value.scheme === "string" &&
		typeof Value.path === "string"
	) {
		return {
			authority: Value.authority ?? "",

			fragment: Value.fragment ?? "",

			path: Value.path,

			query: Value.query ?? "",

			scheme: Value.scheme,
		};
	}

	if (typeof Value === "object") {
		// Legacy DTO spellings: `{ fsPath }`, `{ path }`, `{ href }`,
		// `{ external }`.
		for (const Key of ["href", "external"]) {
			if (typeof Value[Key] === "string") {
				return NormalizeURI(Value[Key]);
			}
		}

		const Native =
			typeof Value.fsPath === "string"
				? Value.fsPath
				: typeof Value.path === "string"
					? Value.path
					: undefined;

		if (Native !== undefined) {
			let Slashed = Native.replace(/\\/g, "/");

			if (!Slashed.startsWith("/")) Slashed = `/${Slashed}`;

			return {
				authority: "",

				fragment: "",

				path: Slashed,

				query: "",

				scheme:
					typeof Value.scheme === "string" ? Value.scheme : "file",
			};
		}
	}

	if (typeof Value !== "string" || Value.length === 0) return Value;

	try {
		const Parsed = new URL(Value);

		let Pathname = Parsed.pathname || "";

		try {
			Pathname = decodeURIComponent(Pathname);
		} catch {}

		return {
			authority: Parsed.host || "",

			fragment: Parsed.hash ? Parsed.hash.slice(1) : "",

			path: Pathname,

			query: Parsed.search ? Parsed.search.slice(1) : "",

			scheme: Parsed.protocol.replace(/:$/, ""),
		};
	} catch {
		return Value;
	}
}
