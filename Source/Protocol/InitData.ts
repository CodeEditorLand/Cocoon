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
 * - `NormalizeUri(Value) -> object`: converts a URI string or component record
 *   into a VS Code URI component record (`scheme`, `authority`, `path`,
 *   `query`, `fragment`) that `URI.revive` accepts.
 * - `NormalizeExtension(Extension) -> object`: normalizes one extension
 *   description: PascalCase aliases become camelCase, `identifier` becomes
 *   `{ _lower, value }`, `extensionLocation` becomes a URI component record,
 *   and `activationEvents` defaults to `[]`.
 * - `NormalizeLanguage(Value) -> string`: normalizes a locale identifier to the
 *   VS Code language-pack spelling used by `environment.appLanguage`
 *   (`de_DE.UTF-8` -> `de`, `zh_CN.UTF-8` -> `zh-cn`, English variants ->
 *   `en`, `C`/`POSIX`/empty -> `en`), mirroring Mountain's
 *   `EnvironmentProvider::NormalizeLanguage`.
 * - `ResolveLanguage(Configured?) -> string`: an explicit configured `locale`
 *   wins, then `VSCODE_NLS_CONFIG` (`resolvedLanguage`/`userLocale`/`locale`),
 *   `VSLANG`, `LC_ALL`, `LANG`, default `en`; mirrors Mountain's
 *   `EnvironmentProvider::ResolveLanguage` so both sides resolve the same
 *   input to the same value.
 * - `NormalizeUriScheme(Value, Fallback?) -> string`: lowercases and validates
 *   one RFC 3986 scheme, returning `Fallback` (`fiddee`) when invalid.
 * - `ResolveUriScheme(Product?) -> string`: runtime `ProductUrlProtocol` env,
 *   else `Product.urlProtocol`, else `fiddee`, lowercased and validated;
 *   mirrors Mountain's `EnvironmentProvider::ResolveUriScheme`.
 * - `InitDataPhase` / `CreateInitDataLifecycle() -> InitDataLifecycle`:
 *   forward-only state machine `InitDataBuilt -> LanguageResolved ->
 *   UriSchemeResolved -> Delivered`; `BuildInitData` advances it as it resolves
 *   the environment fields and returns the payload to the bootstrap transport
 *   boundary (`Bootstrap/Cocoon/Port` owns the actual send).
 * - `NormalizeInitData(Data, Product?) -> object`: makes an init-data payload from
 *   Mountain compatible with the vanilla extension host: an `extensions`
 *   array becomes `{ allExtensions, myExtensions, activationEvents,
 *   versionId }`, extension identifiers gain `_lower`, extension locations
 *   and environment/workspace/log URI strings become component records,
 *   workspace folder URIs and the configuration URI are normalized, and
 *   `autoStart` is forced off so `Drive` owns the single start call.
 *   `environment.appLanguage` is normalized through `ResolveLanguage` and
 *   `environment.appUriScheme` through `NormalizeUriScheme` (missing/invalid
 *   values fall back to the resolved product scheme); a payload without an
 *   `environment` block is left without one. A present `landConfiguration`
 *   field is normalized through `NormalizeConfigurationData`; an absent field
 *   is not added. `Product` supplies the `urlProtocol` fallback for a missing
 *   `environment.appUriScheme`.
 * - `NormalizeConfigurationData(Data) -> object`: normalizes a vanilla
 *   `IConfigurationInitData` payload: every scope (`defaults`, `policy`,
 *   `application`, `userLocal`, `userRemote`, `workspace`) becomes
 *   `{ contents, keys, overrides }` with explicit defaults, `folders` keeps
 *   only `[uri, model]` pairs with URI components, and
 *   `configurationScopes` defaults to `[]`.
 * - `ReadInitDataFile(Product?) -> any`: reads, parses and normalizes
 *   `LAND_INIT_DATA_FILE` when that variable is set and the file exists;
 *   otherwise `undefined`; `Product` is forwarded to `NormalizeInitData` for the
 *   URI scheme fallback.
 * - `BuildInitData(Out, Lifecycle?) -> object`: returns `LAND_INIT_DATA_FILE`
 *   through `NormalizeInitData` when that file exists; otherwise synthesizes
 *   the init-data payload from
 *   `ResolveProduct`, `ScanExtensions`, `LAND_STORAGE_HOME` (default
 *   `os.tmpdir()/land-exthost-storage`), `LAND_LOGS_DIR` (default
 *   `os.tmpdir()/land-exthost-logs`), creating `globalStorage`,
 *   `workspaceStorage` and the logs directory. `environment.appLanguage` uses
 *   `ResolveLanguage()` and `environment.appUriScheme` uses
 *   `ResolveUriScheme(Product)`; both branches advance the supplied (or a
 *   fresh) lifecycle to `Delivered`.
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
 *   `stable`, `appName` from `nameLong`/`nameShort`/`Land`,
 *   `environment.appLanguage` from `ResolveLanguage()` and
 *   `environment.appUriScheme` from `ResolveUriScheme(Product)`.
 *
 * ## Limits
 *
 * - Does not validate a `LAND_INIT_DATA_FILE` payload beyond JSON parsing and
 *   normalizing the fields `NormalizeInitData`/`NormalizeConfigurationData`
 *   know about.
 * - Telemetry identifiers are fixed dev seeds (`land-dev-device`,
 *   `land-machine`, `land-sqm`) plus a random session UUID.
 * - `ScanExtensions` does not read extension `main` files; it only records
 *   manifest fields.
 * - `ResolveLanguage` reads the host environment and does not inspect installed
 *   language packs; `ResolveUriScheme` prefers the runtime
 *   `ProductUrlProtocol` override over `product.json`.
 */

import crypto from "node:crypto";

import fs from "node:fs";

import os from "node:os";

import path from "node:path";

/** Locale normalization used by `environment.appLanguage`; mirrors Mountain. */
export function NormalizeLanguage(Value: unknown): string {

	const Raw = typeof Value === "string" ? Value.trim() : "";

	if (Raw.length === 0) return "en";

	const WithoutEncoding = Raw.split(".")[0] ?? "";

	const WithoutModifier = WithoutEncoding.split("@")[0] ?? "";

	const Normalized = WithoutModifier.replace(/_/g, "-").toLowerCase();

	if (Normalized.length === 0 || Normalized === "c" || Normalized === "posix")
		return "en";

	if (Normalized === "en" || Normalized.startsWith("en-")) return "en";

	if (Normalized === "zh" || Normalized.startsWith("zh-")) {
		return Normalized.includes("hant") || /-(tw|hk|mo)$/.test(Normalized)
			? "zh-tw"
			: "zh-cn";
	}

	if (Normalized === "pt-br") return "pt-br";

	return Normalized.split("-")[0] || "en";
}

/** Resolves the UI language; mirrors Mountain's `EnvironmentProvider::ResolveLanguage`. */
export function ResolveLanguage(Configured?: unknown): string {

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
}

/** Normalizes one URI scheme, falling back to `Fallback` when invalid. */
export function NormalizeUriScheme(
	Value: unknown,
	Fallback: string = "fiddee",
): string {

	const Candidate =
		typeof Value === "string" ? Value.trim().toLowerCase() : "";

	return /^[a-z][a-z0-9+.-]*$/.test(Candidate) ? Candidate : Fallback;
}

/** Resolves the product URI scheme; mirrors Mountain's `ResolveUriScheme`. */
export function ResolveUriScheme(Product?: any): string {

	const FromEnv = process.env["ProductUrlProtocol"];

	const Candidate =
		typeof FromEnv === "string" && FromEnv.trim().length > 0
			? FromEnv
			: Product?.urlProtocol;

	return NormalizeUriScheme(Candidate, "fiddee");
}

/** Ordered phases of one init-data resolution. */
export type InitDataPhase =
	| "InitDataBuilt"
	| "LanguageResolved"
	| "UriSchemeResolved"
	| "Delivered";

/** Forward-only init-data state machine. */
export interface InitDataLifecycle {

	/** Current phase. */
	Phase(): InitDataPhase;

	/** Every phase recorded so far, starting at `InitDataBuilt`. */
	Transitions(): readonly InitDataPhase[];

	/** Advances one phase; throws once `Delivered` is reached. */
	Advance(): InitDataPhase;
}

/** Creates a lifecycle at `InitDataBuilt`. */
export function CreateInitDataLifecycle(): InitDataLifecycle {

	let Phase: InitDataPhase = "InitDataBuilt";

	const Transitions: InitDataPhase[] = [Phase];

	const Next: Readonly<Record<InitDataPhase, InitDataPhase | null>> = {
		InitDataBuilt: "LanguageResolved",

		LanguageResolved: "UriSchemeResolved",

		UriSchemeResolved: "Delivered",

		Delivered: null,
	};

	return {
		Phase: () => Phase,

		Transitions: () => Transitions,

		Advance: () => {
			const Following = Next[Phase];

			if (Following === null) {
				throw new Error(`Cocoon:InitData:InvalidTransition:${Phase}`);
			}

			Phase = Following;

			Transitions.push(Phase);

			return Phase;
		},
	};
}

/** Resolves one `appUriScheme` value, falling back to the product scheme. */
function ResolveUriSchemeValue(Value: unknown, Product?: any): string {

	if (typeof Value === "string" && Value.trim().length > 0) {
		return NormalizeUriScheme(Value, ResolveUriScheme(Product));
	}

	return ResolveUriScheme(Product);
}

/** Resolves the environment fields and advances the lifecycle to `Delivered`. */
function ResolveInitDataEnvironment(
	Data: any,
	Product: any,
	Lifecycle: InitDataLifecycle,
): any {

	if (!Data || typeof Data !== "object") {
		Lifecycle.Advance();

		Lifecycle.Advance();

		Lifecycle.Advance();

		return Data;
	}

	if (!Data.environment || typeof Data.environment !== "object") {
		Lifecycle.Advance();

		Lifecycle.Advance();

		Lifecycle.Advance();

		return Data;
	}

	const Environment = { ...Data.environment };

	Environment.appLanguage = ResolveLanguage(Environment.appLanguage);

	Lifecycle.Advance();

	Environment.appUriScheme = ResolveUriSchemeValue(
		Environment.appUriScheme,
		Product,
	);

	Lifecycle.Advance();

	Data.environment = Environment;

	Lifecycle.Advance();

	return Data;
}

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

/** Converts a URI string or component record into URI components. */
export function NormalizeUri(Value: any): any {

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
				return NormalizeUri(Value[Key]);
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

				scheme: typeof Value.scheme === "string" ? Value.scheme : "file",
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

/** Normalizes one extension description for the vanilla extension host. */
export function NormalizeExtension(Extension: any): any {

	if (!Extension || typeof Extension !== "object") return Extension;

	const Out: any = { ...Extension };

	// Accept both camelCase (serde DTO) and PascalCase field spellings.
	const Aliases: [string, string][] = [
		["Identifier", "identifier"],

		["Name", "name"],

		["Version", "version"],

		["Publisher", "publisher"],

		["Engines", "engines"],

		["Main", "main"],

		["Browser", "browser"],

		["IsBuiltin", "isBuiltin"],

		["IsUnderDevelopment", "isUnderDevelopment"],

		["ExtensionLocation", "extensionLocation"],

		["ActivationEvents", "activationEvents"],

		["Contributes", "contributes"],

		["DisplayName", "displayName"],

		["Description", "description"],

		["Categories", "categories"],

		["ExtensionDependencies", "extensionDependencies"],

		["ExtensionPack", "extensionPack"],

		["EnabledApiProposals", "enabledApiProposals"],

		["Preview", "preview"],

		["Api", "api"],
	];

	for (const [From, To] of Aliases) {
		if (Out[From] !== undefined && Out[To] === undefined) {
			Out[To] = Out[From];
		}

		delete Out[From];
	}

	const Identifier = Out.identifier;

	if (typeof Identifier === "string") {
		Out.identifier = {
			_lower: Identifier.toLowerCase(),

			value: Identifier,
		};
	} else if (Identifier && typeof Identifier === "object") {
		const Value = String(Identifier.value ?? Identifier.Value ?? "");

		Out.identifier = {
			...Identifier,

			_lower: String(
				Identifier._lower ?? Identifier.Lower ?? Value.toLowerCase(),
			),

			value: Value,
		};
	} else if (Out.name && Out.publisher) {
		const Value = `${Out.publisher}.${Out.name}`;

		Out.identifier = { _lower: Value.toLowerCase(), value: Value };
	}

	if (Out.extensionLocation !== undefined) {
		Out.extensionLocation = NormalizeUri(Out.extensionLocation);
	}

	if (!Array.isArray(Out.activationEvents)) {
		Out.activationEvents = [];
	}

	return Out;
}

/** Normalizes a Mountain init-data payload for the vanilla extension host. */
export function NormalizeInitData(Data: any, Product?: any): any {

	if (!Data || typeof Data !== "object") return Data;

	const Out: any = { ...Data };

	if (Out.autoStart) {
		Out.autoStart = false;
	}

	if (Array.isArray(Out.extensions)) {
		const All = Out.extensions.map(NormalizeExtension);

		const ActivationEvents: Record<string, string[]> = {};

		for (const Extension of All) {
			const Key = String(Extension?.identifier?.value ?? "").toLowerCase();

			if (Key) ActivationEvents[Key] = Extension.activationEvents ?? [];
		}

		Out.extensions = {
			activationEvents: ActivationEvents,

			allExtensions: All,

			myExtensions: All.map((Extension: any) => Extension.identifier).filter(
				Boolean,
			),

			versionId: 1,
		};
	} else if (Out.extensions && typeof Out.extensions === "object") {
		const Extensions = Out.extensions;

		const All = Array.isArray(Extensions.allExtensions)

			? Extensions.allExtensions.map(NormalizeExtension)

			: [];

		const RawMy = Array.isArray(Extensions.myExtensions)

			? Extensions.myExtensions
			: All.map((Extension: any) => Extension.identifier);

		const My = RawMy.map((Each: any) => {
			if (typeof Each === "string") {
				return { _lower: Each.toLowerCase(), value: Each };
			}

			if (Each && typeof Each === "object") {
				const Value = String(Each.value ?? Each.Value ?? "");

				return {
					...Each,

					_lower: String(
						Each._lower ?? Each.Lower ?? Value.toLowerCase(),
					),

					value: Value,
				};
			}

			return Each;
		});

		const ActivationEvents =
			Extensions.activationEvents &&
			typeof Extensions.activationEvents === "object" &&
			!Array.isArray(Extensions.activationEvents)

				? { ...Extensions.activationEvents }

				: {};

		for (const Extension of All) {
			const Key = String(Extension?.identifier?.value ?? "").toLowerCase();

			if (Key && !Array.isArray(ActivationEvents[Key])) {
				ActivationEvents[Key] = Extension.activationEvents ?? [];
			}
		}

		Out.extensions = {
			activationEvents: ActivationEvents,

			allExtensions: All,

			myExtensions: My.filter(Boolean),

			versionId: Number(Extensions.versionId ?? 1) || 1,
		};
	}

	if (Out.workspace && typeof Out.workspace === "object") {
		const Workspace = { ...Out.workspace };

		if (Array.isArray(Workspace.folders)) {
			Workspace.folders = Workspace.folders.map((Folder: any) =>
				Folder && typeof Folder === "object"
					? { ...Folder, uri: NormalizeUri(Folder.uri) }
					: Folder,
			);
		}

		if (typeof Workspace.configuration === "string") {
			Workspace.configuration = NormalizeUri(Workspace.configuration);
		}

		Out.workspace = Workspace;
	}

	if (Out.environment && typeof Out.environment === "object") {
		const Environment = { ...Out.environment };

		for (const Key of [
			"appRoot",

			"globalStorageHome",

			"workspaceStorageHome",
		]) {
			if (typeof Environment[Key] === "string") {
				Environment[Key] = NormalizeUri(Environment[Key]);
			}
		}

		for (const Key of [
			"extensionDevelopmentLocationURI",

			"extensionTestsLocationURI",
		]) {
			if (typeof Environment[Key] === "string") {
				Environment[Key] = NormalizeUri(Environment[Key]);
			} else if (Array.isArray(Environment[Key])) {
				Environment[Key] = Environment[Key].map((Each: any) =>
					typeof Each === "string" ? NormalizeUri(Each) : Each,
				);
			}
		}

		Environment.appLanguage = ResolveLanguage(Environment.appLanguage);

		Environment.appUriScheme = ResolveUriSchemeValue(
			Environment.appUriScheme,
			Product,
		);

		Out.environment = Environment;
	}

	for (const Key of ["logsLocation", "nlsBaseUrl"]) {
		if (typeof Out[Key] === "string") {
			Out[Key] = NormalizeUri(Out[Key]);
		}
	}

	if (Out.landConfiguration && typeof Out.landConfiguration === "object") {
		Out.landConfiguration = NormalizeConfigurationData(
			Out.landConfiguration,
		);
	}

	return Out;
}

/** Normalizes one vanilla `ConfigurationModel` scope. */
function NormalizeConfigurationModel(Value: any): any {

	if (!Value || typeof Value !== "object" || Array.isArray(Value)) {
		return { contents: {}, keys: [], overrides: [] };
	}

	const Model: any = { ...Value };

	if (
		!Model.contents ||
		typeof Model.contents !== "object" ||
		Array.isArray(Model.contents)
	) {
		Model.contents = {};
	}

	if (!Array.isArray(Model.keys)) Model.keys = [];

	if (!Array.isArray(Model.overrides)) Model.overrides = [];

	return Model;
}

/** Normalizes a vanilla `IConfigurationInitData` payload. */
export function NormalizeConfigurationData(Data: any): any {

	const Out: any =
		Data && typeof Data === "object" && !Array.isArray(Data)

			? { ...Data }

			: {};

	for (const Scope of [
		"defaults",

		"policy",

		"application",

		"userLocal",

		"userRemote",

		"workspace",
	]) {
		Out[Scope] = NormalizeConfigurationModel(Out[Scope]);
	}

	const Folders: any[] = [];

	if (Array.isArray(Out.folders)) {
		for (const Entry of Out.folders) {
			if (!Array.isArray(Entry) || Entry.length < 2) continue;

			Folders.push([
				NormalizeUri(Entry[0]),

				NormalizeConfigurationModel(Entry[1]),
			]);
		}
	}

	Out.folders = Folders;

	if (!Array.isArray(Out.configurationScopes)) {
		Out.configurationScopes = [];
	}

	return Out;
}

/** Reads and normalizes `LAND_INIT_DATA_FILE` when it is set and readable. */
export function ReadInitDataFile(Product?: any): any {

	const File = process.env["LAND_INIT_DATA_FILE"];

	if (!File || !fs.existsSync(File)) return undefined;

	return NormalizeInitData(ReadJSON(File), Product);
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
}

/** Builds the `ExtHostInitData` payload for the hosted extension host. */
export function BuildInitData(
	Out: string,
	Lifecycle: InitDataLifecycle = CreateInitDataLifecycle(),
): any {

	const File = process.env["LAND_INIT_DATA_FILE"];

	if (File && fs.existsSync(File)) {
		const FileProduct = ResolveProduct(Out);

		return ResolveInitDataEnvironment(
			ReadInitDataFile(FileProduct),
			FileProduct,
			Lifecycle,
		);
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

	const Payload = {
		autoStart: false,

		commit: Product.commit ?? process.env["ProductCommit"] ?? "dev",

		consoleForward: { includeStack: false, logNative: false },

		environment: {
			appHost: "desktop",

			appLanguage: ResolveLanguage(),

			appName: Product.nameLong ?? Product.nameShort ?? "Land",

			appRoot: URI(path.resolve(Out, "..")),

			appUriScheme: ResolveUriScheme(Product),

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

	return ResolveInitDataEnvironment(Payload, Product, Lifecycle);
}
