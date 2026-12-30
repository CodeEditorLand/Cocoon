/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ScanExtensions.ts: projects normalized extension rows into the init-data extension payload.
 *
 * @module Protocol/InitData/Function/Product/ScanExtensions
 *
 * Consumes the typed normalized rows emitted by the shared
 * `Hosted::ExtensionManifest` owner (through Rest's `extensions.manifest.json`
 * cache rows or `LAND_NORMALIZED_EXTENSIONS_FILE`); it never parses raw
 * `package.json` or re-derives activation events from `contributes`. Only rows
 * whose `normalized.schema` is `Land.ExtensionManifest/1` are admitted; a
 * legacy cache file without normalized rows is skipped so the next boundary
 * candidate can be tried.
 */

import fs from "node:fs";

import path from "node:path";

import {
	ReadLandExtensionDirectories,
	ReadLandNormalizedExtensionsFile,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import URI from "../URI/URI.js";

import ReadJSON from "./ReadJSON.js";

import ResolveExtensionsRoot from "./ResolveExtensionsRoot.js";

const BoundaryCandidates = (Out: string): string[] => {

	const Explicit = ReadLandNormalizedExtensionsFile();

	if (Explicit) return [Explicit];

	return [
		path.join(Out, "extensions.manifest.json"),

		path.resolve(Out, "../extensions.manifest.json"),

		path.resolve(Out, "../../extensions.manifest.json"),

		path.resolve(Out, "../Resources/extensions.manifest.json"),
	];
};

const NormalizedSchema = "Land.ExtensionManifest/1";

const HasNormalizedRows = (Extensions: any[]): boolean =>
	Extensions.length === 0 ||
	Extensions.some(
		(Entry: any) =>
			Entry?.normalized &&
			typeof Entry.normalized === "object" &&
			Entry.normalized.schema === NormalizedSchema,
	);

const ReadBoundary = (Out: string): any[] => {

	for (const Candidate of BoundaryCandidates(Out)) {
		if (!fs.existsSync(Candidate)) continue;

		const Parsed = ReadJSON(Candidate);

		if (
			Parsed &&
			Array.isArray(Parsed.extensions) &&
			HasNormalizedRows(Parsed.extensions)
		) {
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

	const Explicit = ReadLandNormalizedExtensionsFile();

	const Roots = Explicit
		? []
		: (ReadLandExtensionDirectories() ?? ResolveExtensionsRoot(Out))
				.split(",")
				.map((Each) => Each.trim())
				.filter((Each) => Each.length > 0);

	const All: any[] = [];

	const ActivationEvents: Record<string, string[]> = {};

	for (const Entry of ReadBoundary(Out)) {
		// Only the normalized row is consumed; a raw `manifest` field is never
		// parsed here.
		const Row = Entry?.normalized;

		if (
			!Row ||
			typeof Row !== "object" ||
			Row.schema !== NormalizedSchema
		) {
			continue;
		}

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

			if (
				!Roots.some((Root) => {
					const Base = path.basename(Root);

					const Parts = Recorded.split(/[\\/]+/).filter(Boolean);

					return (
						Recorded === Root ||
						Recorded.startsWith(`${Root}/`) ||
						Recorded.startsWith(`${Root}\\`) ||
						Parts.includes(Base)
					);
				})
			)

				continue;
		}

		const Events: string[] = Array.isArray(Row.activationEvents)

			? Row.activationEvents.filter(
					(Each: any) => typeof Each === "string",
				)

			: [];

		const Recorded = typeof Entry.path === "string" ? Entry.path : "";

		const ResolvedPath = path.isAbsolute(Recorded)

			? Recorded
			: path.resolve(Out, "..", Recorded || `extensions/${Row.name}`);

		All.push({
			activationEvents: Events,

			aiKey: Row.aiKey,

			api: Row.api,

			browser: Row.browser,

			bugs: Row.bugs,

			capabilities: Row.capabilities,

			categories: Row.categories,

			contributes: Row.contributes ?? {},

			contributionRows: Row.contributionRows,

			description: Row.description ?? "",

			displayName: Row.displayName ?? Row.name,

			enabledApiProposals: Row.enabledApiProposals,

			engines: Row.engines ?? { vscode: "*" },

			extensionDependencies: Row.extensionDependencies,

			extensionKind: Row.extensionKind,

			extensionLocation: URI(ResolvedPath),

			extensionPack: Row.extensionPack,

			homepage: Row.homepage,

			icon: Row.icon,

			identifier: { _lower: ID.toLowerCase(), value: ID },

			isBuiltin: Entry.builtin === true,

			isUserBuiltin: false,

			keywords: Row.keywords,

			license: Row.license,

			main: Row.main,

			name: Row.name,

			preview: Row.preview ?? false,

			publisher: Row.publisher,

			repository: Row.repository,

			type: Row.type,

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
