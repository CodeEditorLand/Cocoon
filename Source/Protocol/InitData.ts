/**
 * # Cocoon/Source/Protocol/InitData.ts: InitData synthesis boundary.
 *
 * @module Protocol/InitData
 *
 * ## Contract
 *
 * - `URI(Value) -> object`: `file` URI component record (`authority`, `fragment`,
 *   `path`, `query`, `scheme`).
 * - `ReadJSON(File) -> any`: parses a JSON file or returns `undefined`.
 * - `ResolveProduct(Out) -> object`: first readable `product.json` from `Out`,
 *   `Out/..` or `Out/../..`, else `{}`.
 * - `ResolveExtensionsRoot(Out) -> string`: `Out/extensions` when present, else
 *   `Out/../extensions`.
 * - `ScanExtensions(Out) -> {all, activationEvents, my}`: reads roots from
 *   `LAND_EXTENSION_DIRS` (comma-separated) or `ResolveExtensionsRoot(Out)`,
 *   accepts a configured root that is itself an extension directory, and keeps
 *   only manifests with `name`, `publisher` and `version`; identifiers are
 *   `<publisher>.<name>` with `_lower` lower-cased.
 * - `BuildInitData(Out) -> object`: returns `LAND_INIT_DATA_FILE` verbatim when
 *   that file exists; otherwise synthesizes the init-data payload from
 *   `ResolveProduct`, `ScanExtensions`, `LAND_STORAGE_HOME` (default
 *   `os.tmpdir()/land-exthost-storage`), `LAND_LOGS_DIR` (default
 *   `os.tmpdir()/land-exthost-logs`), creating `globalStorage`,
 *   `workspaceStorage` and the logs directory.
 * - `VerifyCommit(InitData, Out) -> void`: reads `ResolveProduct(Out)`; when
 *   both `InitData.commit` and `product.commit` are non-empty and differ,
 *   throws `Cocoon:InitData:VersionMismatch:<init>:<product>` (mirrors vanilla
 *   `ExtensionHostExitCode.VersionMismatch` check); absent commits are a no-op.
 * - `VerifyPackaging(Out) -> void`: reads the Rest tree `package.json`
 *   (`Out/package.json` else `Out/../package.json`); when present requires
 *   `type: "module"` (`Cocoon:Packaging:Esm:<file>:type=<value>`) and, when
 *   `main` is set, an `out/` entry (`Cocoon:Packaging:Main:<file>:<main>`);
 *   absent package.json is a no-op.
 * - `MUST` keep every default explicit in the returned payload: `autoStart:
 *   false`, `uiKind: 1`, `workspace: null`, `remote.isRemote: false`,
 *   `version` from product/`ProductVersion`/`1.118.0`, `commit` from
 *   product/`ProductCommit`/`dev`, `quality` from product/`ProductQuality`/
 *   `stable`, `appName` from `nameLong`/`nameShort`/`Land`.
 *
 * ## Limits
 *
 * - Does not validate a `LAND_INIT_DATA_FILE` payload beyond JSON parsing.
 * - Telemetry identifiers are fixed dev seeds (`land-dev-device`,
 *   `land-machine`, `land-sqm`) plus a random session UUID.
 * - `ScanExtensions` does not read extension `main` files; it only records
 *   manifest fields.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** `file` URI component record. */
export function URI(Value: string): Record<string, string> {
	return {
		authority: "",

		fragment: "",

		path: Value,

		query: "",

		scheme: "file",
	};
}

/** Parses a JSON file or returns `undefined`. */
export function ReadJSON(File: string): any {
	try {
		return JSON.parse(fs.readFileSync(File, "utf8"));
	} catch {
		return undefined;
	}
}

/** First readable `product.json` beside `Out`, else `{}`. */
export function ResolveProduct(Out: string): any {
	for (const Candidate of [
		path.join(Out, "product.json"),

		path.resolve(Out, "../product.json"),

		path.resolve(Out, "../../product.json"),
	]) {
		const Parsed = ReadJSON(Candidate);

		if (Parsed) return Parsed;
	}

	return {};
}

/** Refuses a commit mismatch between init data and the Rest product tree. */
export function VerifyCommit(InitData: any, Out: string): void {
	const Product = ResolveProduct(Out);

	const RendererCommit = String(InitData?.commit ?? "").trim();

	const ProductCommit = String(Product?.commit ?? "").trim();

	if (
		RendererCommit.length > 0 &&
		ProductCommit.length > 0 &&
		RendererCommit !== ProductCommit
	) {
		throw new Error(
			`Cocoon:InitData:VersionMismatch:${RendererCommit}:${ProductCommit}`,
		);
	}
}

/** Refuses a non-ESM Rest tree or a `main` outside `out/`. */
export function VerifyPackaging(Out: string): void {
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
}

/** `Out/extensions` when present, else `Out/../extensions`. */
export function ResolveExtensionsRoot(Out: string): string {
	const Direct = path.join(Out, "extensions");

	if (fs.existsSync(Direct)) return Direct;

	return path.resolve(Out, "../extensions");
}

/** Scans configured extension roots into the init-data extension payload. */
export function ScanExtensions(Out: string): {
	all: any[];

	activationEvents: Record<string, string[]>;

	my: any[];
} {
	const Root = ResolveExtensionsRoot(Out);

	const Roots = (process.env["LAND_EXTENSION_DIRS"] ?? Root)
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
}

/** Builds the `ExtHostInitData` payload for the hosted extension host. */
export function BuildInitData(Out: string): any {
	const File = process.env["LAND_INIT_DATA_FILE"];

	if (File && fs.existsSync(File)) {
		return ReadJSON(File);
	}

	const Product = ResolveProduct(Out);

	const Extensions = ScanExtensions(Out);

	const StorageRoot =
		process.env["LAND_STORAGE_HOME"] ??
		path.join(os.tmpdir(), "land-exthost-storage");

	const LogsRoot =
		process.env["LAND_LOGS_DIR"] ??
		path.join(os.tmpdir(), "land-exthost-logs");

	fs.mkdirSync(path.join(StorageRoot, "globalStorage"), { recursive: true });

	fs.mkdirSync(path.join(StorageRoot, "workspaceStorage"), {
		recursive: true,
	});

	fs.mkdirSync(LogsRoot, { recursive: true });

	return {
		autoStart: false,

		commit: Product.commit ?? process.env["ProductCommit"] ?? "dev",

		consoleForward: { includeStack: false, logNative: false },

		environment: {
			appHost: "desktop",

			appLanguage: "en",

			appName: Product.nameLong ?? Product.nameShort ?? "Land",

			appRoot: URI(path.resolve(Out, "..")),

			appUriScheme: Product.urlProtocol ?? "land",

			globalStorageHome: URI(path.join(StorageRoot, "globalStorage")),

			isExtensionDevelopmentDebug: false,

			isExtensionTelemetryLoggingOnly: true,

			useHostProxy: false,

			workspaceStorageHome: URI(
				path.join(StorageRoot, "workspaceStorage"),
			),
		},

		extensions: {
			activationEvents: Extensions.activationEvents,

			allExtensions: Extensions.all,

			myExtensions: Extensions.my,

			versionId: 1,
		},

		logLevel: 3,

		loggers: [],

		logsLocation: URI(LogsRoot),

		parentPid: process.pid,

		quality: Product.quality ?? process.env["ProductQuality"] ?? "stable",

		remote: { authority: undefined, connectionData: null, isRemote: false },

		telemetryInfo: {
			devDeviceId: "land-dev-device",

			firstSessionDate: new Date().toISOString(),

			machineId: "land-machine",

			msftInternal: false,

			sessionId: crypto.randomUUID(),

			sqmId: "land-sqm",
		},

		uiKind: 1,

		version: Product.version ?? process.env["ProductVersion"] ?? "1.118.0",

		workspace: null,
	};
}
