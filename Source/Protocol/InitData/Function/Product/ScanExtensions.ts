/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ScanExtensions.ts: scans configured extension roots into the init-data extension payload.
 *
 * @module Protocol/InitData/Function/Product/ScanExtensions
 */

import fs from "node:fs";

import path from "node:path";

import URI from "../URI/URI.js";

import ReadJSON from "./ReadJSON.js";

import ResolveExtensionsRoot from "./ResolveExtensionsRoot.js";

/** Scans configured extension roots into the init-data extension payload. */
export default (
	Out: string,
): {

	all: any[];

	activationEvents: Record<string, string[]>;

	my: any[];
} => {

	const Roots = (
		process.env["LAND_EXTENSION_DIRS"] ?? ResolveExtensionsRoot(Out)
	)
		.split(",")
		.map((Each) => Each.trim())
		.filter((Each) => Each.length > 0);

	const All: any[] = [];

	const ActivationEvents: Record<string, string[]> = {};

	for (const ExtensionRoot of Roots) {
		if (!fs.existsSync(ExtensionRoot)) continue;

		let Entries: fs.Dirent[];

		try {
			Entries = fs.readdirSync(ExtensionRoot, { withFileTypes: true });
		} catch {
			continue;
		}

		// A configured root may itself be an extension directory.
		const SelfManifest = ReadJSON(path.join(ExtensionRoot, "package.json"));

		const Directories = SelfManifest
			? [path.basename(ExtensionRoot)]
			: Entries.filter((Entry) => Entry.isDirectory()).map(
					(Entry) => Entry.name,
				);

		const Base = SelfManifest ? path.dirname(ExtensionRoot) : ExtensionRoot;

		for (const DirectoryName of Directories) {
			const Directory = path.join(Base, DirectoryName);

			const Manifest = ReadJSON(path.join(Directory, "package.json"));

			if (
				!Manifest ||
				!Manifest.name ||
				!Manifest.publisher ||
				!Manifest.version
			) {
				continue;
			}

			const ID = `${Manifest.publisher}.${Manifest.name}`;

			const Identifier = { _lower: ID.toLowerCase(), value: ID };

			const Events: string[] = Array.isArray(Manifest.activationEvents)

				? Manifest.activationEvents
				: [];

			All.push({
				activationEvents: Events,
				browser: Manifest.browser,
				contributes: Manifest.contributes ?? {},
				description: Manifest.description ?? "",
				displayName: Manifest.displayName ?? Manifest.name,
				enabledApiProposals: Manifest.enabledApiProposals,
				engines: Manifest.engines ?? { vscode: "*" },
				extensionDependencies: Manifest.extensionDependencies,
				extensionLocation: URI(Directory),
				extensionPack: Manifest.extensionPack,
				identifier: Identifier,
				isBuiltin: true,
				isUserBuiltin: false,
				main: Manifest.main,
				name: Manifest.name,
				preview: Manifest.preview ?? false,
				publisher: Manifest.publisher,
				version: Manifest.version,
			});

			ActivationEvents[ID.toLowerCase()] = Events;
		}
	}

	return {
		activationEvents: ActivationEvents,

		all: All,

		my: All.map((Each) => Each.identifier),
	};
};
