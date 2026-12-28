/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ScanExtensions.ts: projects normalized extension rows into the init-data extension payload.
 *
 * @module Protocol/InitData/Function/Product/ScanExtensions
 *
 * Consumes the typed normalized rows emitted by the shared
 * `Hosted::ExtensionManifest` owner (through Rest's `extensions.manifest.json`
 * cache rows or `LAND_NORMALIZED_EXTENSIONS_FILE`); it never parses raw
 * `package.json` or re-derives activation events from `contributes`.
 */

import fs from "node:fs";

import path from "node:path";

import URI from "../URI/URI.js";

import ReadJSON from "./ReadJSON.js";

import ResolveExtensionsRoot from "./ResolveExtensionsRoot.js";

const BoundaryCandidates = (Out: string): string[] => {
	const Explicit = process.env["LAND_NORMALIZED_EXTENSIONS_FILE"];

	if (Explicit) return [Explicit];

	return [
		path.join(Out, "extensions.manifest.json"),

		path.resolve(Out, "../extensions.manifest.json"),

		path.resolve(Out, "../../extensions.manifest.json"),

		path.resolve(Out, "../Resources/extensions.manifest.json"),
	];
};

const ReadBoundary = (Out: string): any[] => {
	for (const Candidate of BoundaryCandidates(Out)) {
		if (!fs.existsSync(Candidate)) continue;

		const Parsed = ReadJSON(Candidate);

		if (Parsed && Array.isArray(Parsed.extensions)) {
			return Parsed.extensions;
		}
	}

	return [];
};

/** Projects normalized extension rows into the init-data extension payload. */
export default (
	Out: string,
): {
	all: any[];

	activationEvents: Record<string, string[]>;

	my: any[];
} => {
	const Explicit = process.env["LAND_NORMALIZED_EXTENSIONS_FILE"];

	const Roots = Explicit
		? []
		: (
				process.env["LAND_EXTENSION_DIRS"] ?? ResolveExtensionsRoot(Out)
			)
				.split(",")
				.map((Each) => Each.trim())
				.filter((Each) => Each.length > 0);

	const All: any[] = [];

	const ActivationEvents: Record<string, string[]> = {};

	for (const Entry of ReadBoundary(Out)) {
		// Only the normalized row is consumed; a raw `manifest` field is never
		// parsed here.
		const Row = Entry?.normalized;

		if (!Row || typeof Row !== "object") continue;

		if (
			!Row.name ||
			!Row.publisher ||
			!Row.version ||
			typeof Row.name !== "string" ||
			typeof Row.publisher !== "string" ||
			typeof Row.version !== "string"
		) {
			continue;
		}

		const ID =
			typeof Row.identifier?.value === "string"
				? Row.identifier.value
				: `${Row.publisher}.${Row.name}`;

		if (!Explicit && Roots.length > 0) {
			const Recorded = typeof Entry.path === "string" ? Entry.path : "";

			const Matches = Roots.some((Root) => {
				const Base = path.basename(Root);

				const Parts = Recorded.split(/[\\/]+/).filter(Boolean);

				return (
					Recorded === Root ||
					Recorded.startsWith(`${Root}/`) ||
					Recorded.startsWith(`${Root}\\`) ||
					Parts.includes(Base)
				);
			});

			if (!Matches) continue;
		}

		const Events: string[] = Array.isArray(Row.activationEvents)
			? Row.activationEvents.filter(
					(Each: any) => typeof Each === "string",
				)
			: [];

		const Recorded =
			typeof Entry.path === "string" ? Entry.path : "";

		const ResolvedPath = path.isAbsolute(Recorded)
			? Recorded
			: path.resolve(Out, "..", Recorded || `extensions/${Row.name}`);

		All.push({
			activationEvents: Events,

			browser: Row.browser,

			contributes: Row.contributes ?? {},

			contributionRows: Row.contributionRows,

			description: Row.description ?? "",

			displayName: Row.displayName ?? Row.name,

			enabledApiProposals: Row.enabledApiProposals,

			engines: Row.engines ?? { vscode: "*" },

			extensionDependencies: Row.extensionDependencies,

			extensionLocation: URI(ResolvedPath),

			extensionPack: Row.extensionPack,

			identifier: { _lower: ID.toLowerCase(), value: ID },

			isBuiltin: Entry.builtin === true,

			isUserBuiltin: false,

			main: Row.main,

			name: Row.name,

			preview: false,

			publisher: Row.publisher,

			version: Row.version,
		});

		ActivationEvents[ID.toLowerCase()] = Events;
	}

	return {
		activationEvents: ActivationEvents,

		all: All,

		my: All.map((Each) => Each.identifier),
	};
};
