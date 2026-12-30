/**
 * # Cocoon/Test/InitData.test.ts: Rest, InitData and Drive boundary gates.
 *
 * @module Test/InitData
 *
 * ## Contract
 *
 * - `BuildInitData returns LAND_INIT_DATA_FILE verbatim`: an existing override
 *   file wins over synthesis and a missing `loggers` list is defaulted to `[]`
 *   (the vanilla `ExtHostLoggerService` maps over it at construction).
 * - `BuildInitData normalizes landConfiguration from LAND_INIT_DATA_FILE`:
 *   a present `landConfiguration` gains every vanilla scope, folder URI
 *   component records and `configurationScopes: []`, while unrelated fields
 *   stay untouched.
 * - `BuildInitData synthesizes defaults and scans extensions`: product.json
 *   fields, one normalized extension row from `extensions.manifest.json`
 *   (entries without a `Land.ExtensionManifest/1` normalized row are skipped,
 *   raw manifests are never parsed), storage/log directories created, explicit defaults
 *   (`autoStart: false`, `uiKind: 1`, `workspace: null`, `remote.isRemote:
 *   false`, dev telemetry seeds).
 * - `BuildInitData falls back to defaults when product.json is absent`:
 *   `version: 1.118.0`, `commit: dev`, `quality: stable`, `appName: Land`.
 * - `BuildInitData derives storage and logs from the host descriptor`:
 *   `LAND_ENVIRONMENT_DESCRIPTOR` (`Land.EnvironmentDescriptor/1`) supplies
 *   `logsLocation` from `logsPath` and `globalStorageHome`/`workspaceStorageHome`
 *   under `<userDataDir>/User`; an invalid schema is ignored and explicit
 *   `LAND_STORAGE_HOME`/`LAND_LOGS_DIR` still win.
 * - `ScanExtensions consumes normalized rows from an explicit boundary`:
 *   `LAND_NORMALIZED_EXTENSIONS_FILE` rows become the extension payload and
 *   raw `package.json` files are ignored.
 * - `skips a legacy raw-manifest boundary and falls through to the normalized
 *   candidate`: a legacy candidate with only raw manifests is skipped and the
 *   next candidate's `Land.ExtensionManifest/1` rows (including metadata
 *   passthrough) become the extension payload.
 * - `ResolveOut prefers LAND_VSCODE_OUT with the extension-host entry`: explicit
 *   environment candidate wins over derived paths.
 * - `Drive calls the declared ExtHostContext methods in order`: fake RPC
 *   records the five `DriveCalls` in order with exact arguments (including the
 *   initial `$acceptConfigurationChanged` with `ConfigurationData(InitData)`
 *   and an empty change, and an empty `$startExtensionHost` delta); empty
 *   `LAND_ACTIVATE_EVENT` skips `$activateByEvent`; the default delay is
 *   `LatencyBudgets.DriveDefaultMs` (0) and schedules no clock timer, an
 *   explicit `Delay` waits on the injected `Clock` after seeding the extension
 *   snapshot, `LAND_DRIVE_DELAY_MS` overrides the default, a cancelled wait
 *   skips every RPC call, and an unavailable clock proceeds in order.
 * - `Drive sends an empty extension delta so the seeded registry keeps 95
 *   unique extensions`: with 95 init-data extensions, the `$startExtensionHost`
 *   delta has empty `toAdd`/`myToAdd`/`toRemove`/`myToRemove`/
 *   `addActivationEvents` and carries `versionId`; applying it to a model of
 *   the vanilla `ExtHostExtensionService` (constructor seeds both registries
 *   from init data, `deltaExtensions` concatenates old + `toAdd` and logs
 *   duplicates) logs nothing and leaves the global and local registries at 95.
 * - `Drive initializes configuration from InitData.landConfiguration`: the
 *   normalized payload with real nested contents is sent to both
 *   `$initializeConfiguration` and the initial `$acceptConfigurationChanged`
 *   instead of empty scopes.
 * - `VerifyCommit rejects a commit mismatch and accepts absent commits`:
 *   matching commits pass; differing commits throw
 *   `Cocoon:InitData:VersionMismatch:<init>:<product>`; absent product commit is
 *   a no-op.
 * - `VerifyPackaging requires ESM and an out/ main`: valid `{type:"module",
 *   main:"./out/main.js"}` passes; commonjs type throws `Cocoon:Packaging:Esm:`;
 *   main outside `out/` throws `Cocoon:Packaging:Main:`; absent package.json is
 *   a no-op.
 * - `ConfigurationInspect returns the vanilla inspect shape`: resolves
 *   `value` with memory > workspaceFolder > workspace > user > default
 *   precedence alongside all individual values; nested `contents` are walked
 *   by dots while a flat `contents[Key]` still resolves.
 * - `ApplyConfigurationChange sends the vanilla accept call`: forwards
 *   `$acceptConfigurationChanged(data, change)` through the configuration
 *   proxy.
 * - `Drive applies LAND_EXTENSION_DELTA_FILE after activation`: a JSON next
 *   snapshot is sent through `$deltaExtensions` as the final call.
 * - `ExtensionDelta computes the vanilla delta and ApplyExtensionDelta sends it`:
 *   `toAdd`/`toRemove`/`myToAdd`/`myToRemove`/`addActivationEvents` and
 *   incremented `versionId` through `$deltaExtensions` (`DeltaCalls`).
 * - `ResolveLanguage mirrors Mountain's normalization and env precedence`:
 *   a configured locale wins, then `VSCODE_NLS_CONFIG`
 *   (`resolvedLanguage`), `VSLANG`, `LC_ALL`, `LANG`, default `en`;
 *   `zh-TW`/`zh-Hant-HK` normalize to `zh-tw`, `pt_BR` to `pt-br`, `C` to `en`.
 * - `ResolveURIScheme prefers ProductURLProtocol and validates the scheme`:
 *   the environment override wins over `product.json`, invalid schemes fall
 *   back to `fiddee`.
 * - `BuildInitData resolves appLanguage/appUriScheme and advances the lifecycle`:
 *   the synthesized payload carries the resolved environment values and the
 *   lifecycle transitions `InitDataBuilt -> LanguageResolved ->
 *   URISchemeResolved -> Delivered`; advancing past `Delivered` throws.
 * - `MUST` restore every environment variable it changes.
 *
 * ## Limits
 *
 * - Does not assert `ResolveOut` throws when the environment candidate is
 *   missing; a sibling `@codeeditorland/rest` package may satisfy a derived
 *   candidate in this workspace.
 * - Does not launch the real extension host; all boundaries are exercised with
 *   fake RPC objects and temporary directories.
 */

import fs from "node:fs";

import os from "node:os";

import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { CreateManualClock } from "@codeeditorland/common/Target/Function/Clock.js";

import {
	ApplyConfigurationChange,
	ApplyExtensionDelta,
	ConfigurationData,
	ConfigurationInspect,
	DeltaCalls,
	Drive,
	DriveCalls,
	ExtensionDelta,
} from "../Source/Protocol/Drive.js";

import {
	BuildInitData,
	CreateInitDataLifecycle,
	NormalizeLanguage,
	ResolveLanguage,
	ResolveProduct,
	ResolveURIScheme,
	ScanExtensions,
	URI,
	VerifyCommit,
	VerifyPackaging,
} from "../Source/Protocol/InitData.js";

import { LatencyBudgets } from "../Source/Protocol/Latency.js";

import { ExtensionDescriptionOf } from "../Source/Protocol/MainContext.js";

import { Entry, ResolveOut } from "../Source/Protocol/Rest.js";

const Saved = new Map<string, string | undefined>();

function SetEnv(Key: string, Value: string | undefined): void {

	if (!Saved.has(Key)) {
		Saved.set(Key, process.env[Key]);
	}

	if (Value === undefined) {
		delete process.env[Key];
	} else {
		process.env[Key] = Value;
	}
}

afterEach(() => {
	for (const [Key, Value] of Saved) {
		if (Value === undefined) {
			delete process.env[Key];
		} else {
			process.env[Key] = Value;
		}
	}

	Saved.clear();
});

function TempDir(): string {

	return fs.mkdtempSync(path.join(os.tmpdir(), "cocoon-boundary-"));
}

function Write(File: string, Body: string): void {

	fs.mkdirSync(path.dirname(File), { recursive: true });

	fs.writeFileSync(File, Body, "utf8");
}

describe("InitData boundary", () => {
	it("BuildInitData returns LAND_INIT_DATA_FILE verbatim", () => {
		const Dir = TempDir();

		const File = path.join(Dir, "init.json");

		Write(File, JSON.stringify({ custom: true, version: "override" }));

		SetEnv("LAND_INIT_DATA_FILE", File);

		expect(BuildInitData(Dir)).toEqual({
			custom: true,
			loggers: [],
			version: "override",
		});
	});

	it("BuildInitData keeps a provided loggers list and defaults a missing one", () => {
		const Dir = TempDir();

		const File = path.join(Dir, "init.json");

		Write(
			File,

			JSON.stringify({
				logLevel: 3,

				logsLocation: "file:///logs",

				version: "override",
			}),
		);

		SetEnv("LAND_INIT_DATA_FILE", File);

		const Data = BuildInitData(Dir);

		expect(Data.loggers).toEqual([]);

		expect(Data.logLevel).toBe(3);

		Write(
			File,

			JSON.stringify({
				loggers: [{ id: "window", resource: "file:///w" }],

				version: "override",
			}),
		);

		expect(BuildInitData(Dir).loggers).toEqual([
			{ id: "window", resource: "file:///w" },
		]);
	});

	it("BuildInitData normalizes landConfiguration from LAND_INIT_DATA_FILE", () => {
		const Dir = TempDir();

		const File = path.join(Dir, "init.json");

		Write(
			File,

			JSON.stringify({
				custom: true,

				landConfiguration: {
					defaults: {
						contents: { editor: { fontSize: 14 } },

						keys: ["editor.fontSize"],

						overrides: [],
					},

					folders: [
						[
							"file:///work",

							{
								contents: { "editor.tabSize": 2 },

								keys: [],

								overrides: [],
							},
						],
					],
				},
			}),
		);

		SetEnv("LAND_INIT_DATA_FILE", File);

		const Data = BuildInitData(Dir);

		expect(Data.custom).toBe(true);

		const Configuration = Data.landConfiguration;

		expect(Configuration.defaults.contents).toEqual({
			editor: { fontSize: 14 },
		});

		expect(Configuration.defaults.keys).toEqual(["editor.fontSize"]);

		for (const Scope of [
			"policy",

			"application",

			"userLocal",

			"userRemote",

			"workspace",
		]) {
			expect(Configuration[Scope]).toEqual({
				contents: {},
				keys: [],
				overrides: [],
			});
		}

		expect(Configuration.configurationScopes).toEqual([]);

		expect(Configuration.folders).toHaveLength(1);

		expect(Configuration.folders[0][0]).toEqual({
			authority: "",

			fragment: "",

			path: "/work",

			query: "",

			scheme: "file",
		});

		expect(Configuration.folders[0][1].contents).toEqual({
			"editor.tabSize": 2,
		});
	});

	it("BuildInitData synthesizes defaults and scans extensions", () => {
		const Root = TempDir();

		const Out = path.join(Root, "out");

		const Storage = path.join(Root, "storage");

		const Logs = path.join(Root, "logs");

		Write(
			path.join(Out, "product.json"),

			JSON.stringify({
				commit: "abc123",

				nameLong: "Land Test",

				quality: "insider",

				urlProtocol: "land",

				version: "9.9.9",
			}),
		);

		Write(
			path.join(Out, "extensions.manifest.json"),

			JSON.stringify({
				count: 2,

				extensions: [
					{
						builtin: true,

						id: "acme.alpha",

						normalized: {
							activationEvents: [
								"onStartup",
								"onCommand:acme.cmd",
							],

							contributes: {},

							contributionRows: {
								activationEvents: [
									"onStartup",
									"onCommand:acme.cmd",
								],

								commands: ["acme.cmd"],
							},

							description: "A",

							displayName: "Alpha",

							identifier: {
								_lower: "acme.alpha",

								value: "acme.alpha",
							},

							main: "./out.js",

							name: "alpha",

							publisher: "acme",

							schema: "Land.ExtensionManifest/1",

							version: "1.0.0",
						},

						path: "extensions/alpha",
					},
					{
						builtin: true,

						id: "acme.invalid",

						manifest: {
							name: "invalid",

							publisher: "acme",

							version: "1.0.0",
						},

						path: "extensions/invalid",
					},
				],

				version: 1,
			}),
		);

		SetEnv("LAND_INIT_DATA_FILE", undefined);

		SetEnv("LAND_EXTENSION_DIRS", undefined);

		SetEnv("LAND_NORMALIZED_EXTENSIONS_FILE", undefined);

		SetEnv("LAND_STORAGE_HOME", Storage);

		SetEnv("LAND_LOGS_DIR", Logs);

		SetEnv("ProductCommit", undefined);

		SetEnv("ProductQuality", undefined);

		SetEnv("ProductVersion", undefined);

		const Data = BuildInitData(Out);

		expect(Data.autoStart).toBe(false);

		expect(Data.uiKind).toBe(1);

		expect(Data.workspace).toBeNull();

		expect(Data.remote.isRemote).toBe(false);

		expect(Data.version).toBe("9.9.9");

		expect(Data.commit).toBe("abc123");

		expect(Data.quality).toBe("insider");

		expect(Data.environment.appName).toBe("Land Test");

		expect(Data.environment.appRoot).toEqual(URI(path.resolve(Out, "..")));

		expect(Data.extensions.allExtensions).toHaveLength(1);

		expect(Data.extensions.allExtensions[0].identifier).toEqual({
			_lower: "acme.alpha",

			value: "acme.alpha",
		});

		expect(Data.extensions.activationEvents["acme.alpha"]).toEqual([
			"onStartup",

			"onCommand:acme.cmd",
		]);

		expect(Data.extensions.myExtensions).toHaveLength(1);

		expect(
			Data.extensions.allExtensions[0].contributionRows.commands,
		).toEqual(["acme.cmd"]);

		expect(Data.extensions.allExtensions[0].isBuiltin).toBe(true);

		expect(Data.extensions.versionId).toBe(1);

		expect(Data.telemetryInfo.devDeviceId).toBe("land-dev-device");

		expect(Data.telemetryInfo.machineId).toBe("land-machine");

		expect(Data.telemetryInfo.sqmId).toBe("land-sqm");

		expect(fs.existsSync(path.join(Storage, "globalStorage"))).toBe(true);

		expect(fs.existsSync(path.join(Storage, "workspaceStorage"))).toBe(
			true,
		);

		expect(fs.existsSync(Logs)).toBe(true);
	});

	it("BuildInitData falls back to defaults when product.json is absent", () => {
		const Root = TempDir();

		const Out = path.join(Root, "out");

		fs.mkdirSync(Out, { recursive: true });

		SetEnv("LAND_INIT_DATA_FILE", undefined);

		SetEnv("LAND_EXTENSION_DIRS", path.join(Root, "no-extensions"));

		SetEnv("LAND_STORAGE_HOME", path.join(Root, "storage"));

		SetEnv("LAND_LOGS_DIR", path.join(Root, "logs"));

		SetEnv("ProductCommit", undefined);

		SetEnv("ProductQuality", undefined);

		SetEnv("ProductVersion", undefined);

		const Data = BuildInitData(Out);

		expect(Data.version).toBe("1.118.0");

		expect(Data.commit).toBe("dev");

		expect(Data.quality).toBe("stable");

		expect(Data.environment.appName).toBe("Land");

		expect(Data.extensions.allExtensions).toEqual([]);

		expect(Data.extensions.myExtensions).toEqual([]);

		expect(ResolveProduct(Out)).toEqual({});
	});

	it("BuildInitData derives storage and logs from the host descriptor", () => {
		const Root = TempDir();

		const Out = path.join(Root, "out");

		fs.mkdirSync(Out, { recursive: true });

		const UserDataDir = path.join(Root, "profile");

		const LogsPath = path.join(UserDataDir, "logs", "20261228T180000");

		SetEnv("LAND_INIT_DATA_FILE", undefined);

		SetEnv("LAND_EXTENSION_DIRS", path.join(Root, "no-extensions"));

		SetEnv("LAND_STORAGE_HOME", undefined);

		SetEnv("LAND_LOGS_DIR", undefined);

		SetEnv(
			"LAND_ENVIRONMENT_DESCRIPTOR",

			JSON.stringify({
				builtinExtensionsPath: "",

				devLog: null,

				extensionsPath: path.join(Root, "Lodge", "extensions-dir"),

				homeDir: Root,

				logsPath: LogsPath,

				schema: "Land.EnvironmentDescriptor/1",

				tmpDir: Root,

				userDataDir: UserDataDir,
			}),
		);

		const Data = BuildInitData(Out);

		expect(Data.logsLocation).toEqual(URI(LogsPath));

		expect(Data.environment.globalStorageHome).toEqual(
			URI(path.join(UserDataDir, "User", "globalStorage")),
		);

		expect(Data.environment.workspaceStorageHome).toEqual(
			URI(path.join(UserDataDir, "User", "workspaceStorage")),
		);

		expect(
			fs.existsSync(path.join(UserDataDir, "User", "globalStorage")),
		).toBe(true);

		expect(
			fs.existsSync(path.join(UserDataDir, "User", "workspaceStorage")),
		).toBe(true);

		expect(fs.existsSync(LogsPath)).toBe(true);

		// Explicit overrides still win over the host descriptor.
		const OverrideStorage = path.join(Root, "storage");

		const OverrideLogs = path.join(Root, "logs");

		SetEnv("LAND_STORAGE_HOME", OverrideStorage);

		SetEnv("LAND_LOGS_DIR", OverrideLogs);

		const Overridden = BuildInitData(Out);

		expect(Overridden.logsLocation).toEqual(URI(OverrideLogs));

		expect(Overridden.environment.globalStorageHome).toEqual(
			URI(path.join(OverrideStorage, "globalStorage")),
		);

		// A foreign schema is ignored and the previous temp defaults apply.
		SetEnv("LAND_STORAGE_HOME", undefined);

		SetEnv("LAND_LOGS_DIR", undefined);

		SetEnv(
			"LAND_ENVIRONMENT_DESCRIPTOR",

			JSON.stringify({ logsPath: LogsPath, schema: "Other/1" }),
		);

		expect(BuildInitData(Out).logsLocation).toEqual(
			URI(path.join(os.tmpdir(), "land-exthost-logs")),
		);
	});

	it("ScanExtensions consumes normalized rows from an explicit boundary", () => {
		const Root = TempDir();

		const Boundary = path.join(Root, "normalized.json");

		Write(
			Boundary,

			JSON.stringify({
				count: 1,

				extensions: [
					{
						builtin: false,

						id: "acme.self",

						normalized: {
							activationEvents: ["onStartup"],

							contributes: {},

							contributionRows: {
								activationEvents: ["onStartup"],
							},

							name: "self",

							publisher: "acme",

							schema: "Land.ExtensionManifest/1",

							version: "2.0.0",
						},

						path: path.join(Root, "self"),
					},
				],

				version: 1,
			}),
		);

		// A raw package.json in the root is never read.
		Write(
			path.join(Root, "self", "package.json"),

			JSON.stringify({
				activationEvents: ["onDebug"],

				name: "self",

				publisher: "acme",

				version: "9.9.9",
			}),
		);

		SetEnv("LAND_EXTENSION_DIRS", undefined);

		SetEnv("LAND_NORMALIZED_EXTENSIONS_FILE", Boundary);

		const Scanned = ScanExtensions(path.join(Root, "out"));

		expect(Scanned.all).toHaveLength(1);

		expect(Scanned.all[0].identifier.value).toBe("acme.self");

		expect(Scanned.all[0].version).toBe("2.0.0");

		expect(Scanned.all[0].activationEvents).toEqual(["onStartup"]);

		expect(Scanned.all[0].isBuiltin).toBe(false);

		expect(Scanned.my).toHaveLength(1);

		SetEnv("LAND_NORMALIZED_EXTENSIONS_FILE", undefined);
	});

	it("skips a legacy raw-manifest boundary and falls through to the normalized candidate", () => {
		const Root = TempDir();

		const Out = path.join(Root, "out");

		const Resources = path.join(Root, "Resources");

		fs.mkdirSync(Out, { recursive: true });

		fs.mkdirSync(Resources, { recursive: true });

		// Legacy cache candidate: raw manifest only, no normalized row.
		Write(
			path.join(Out, "extensions.manifest.json"),

			JSON.stringify({
				count: 1,

				extensions: [
					{
						builtin: true,

						id: "acme.legacy",

						manifest: {
							name: "legacy",

							publisher: "acme",

							version: "1.0.0",
						},

						path: "extensions/legacy",
					},
				],

				version: 1,
			}),
		);

		// Next candidate carries the normalized boundary.
		Write(
			path.join(Resources, "extensions.manifest.json"),

			JSON.stringify({
				count: 1,

				extensions: [
					{
						builtin: true,

						id: "acme.current",

						normalized: {
							activationEvents: ["onStartup"],

							aiKey: "ai-key",

							api: "1",

							bugs: { url: "https://example.invalid/issues" },

							capabilities: {
								untrustedWorkspaces: { supported: "limited" },
							},

							categories: ["SCM Providers"],

							contributes: {},

							contributionRows: {
								activationEvents: ["onStartup"],
							},

							description: "Current",

							displayName: "Current Extension",

							enabledApiProposals: ["workspaceFolderLocations"],

							engines: { vscode: "^1.90.0" },

							extensionDependencies: ["vscode.other"],

							extensionKind: ["workspace"],

							extensionPack: [],

							homepage: "https://example.invalid",

							icon: "resources/icon.png",

							identifier: {
								_lower: "acme.current",

								value: "acme.current",
							},

							keywords: ["current"],

							license: "MIT",

							main: "./out/main.js",

							name: "current",

							preview: true,

							publisher: "acme",

							repository: {
								url: "https://example.invalid/repository",
							},

							schema: "Land.ExtensionManifest/1",

							type: "commonjs",

							version: "2.0.0",
						},

						path: "extensions/current",
					},
				],

				version: 1,
			}),
		);

		SetEnv("LAND_EXTENSION_DIRS", undefined);

		SetEnv("LAND_NORMALIZED_EXTENSIONS_FILE", undefined);

		const Scanned = ScanExtensions(Out);

		expect(Scanned.all).toHaveLength(1);

		expect(Scanned.all[0].identifier.value).toBe("acme.current");

		expect(Scanned.all[0].version).toBe("2.0.0");

		expect(Scanned.all[0].activationEvents).toEqual(["onStartup"]);

		expect(Scanned.all[0].categories).toEqual(["SCM Providers"]);

		expect(Scanned.all[0].keywords).toEqual(["current"]);

		expect(Scanned.all[0].aiKey).toBe("ai-key");

		expect(Scanned.all[0].api).toBe("1");

		expect(Scanned.all[0].type).toBe("commonjs");

		expect(Scanned.all[0].extensionKind).toEqual(["workspace"]);

		expect(Scanned.all[0].capabilities).toEqual({
			untrustedWorkspaces: { supported: "limited" },
		});

		expect(Scanned.all[0].extensionDependencies).toEqual(["vscode.other"]);

		expect(Scanned.all[0].extensionPack).toEqual([]);

		expect(Scanned.all[0].preview).toBe(true);

		expect(Scanned.all[0].license).toBe("MIT");

		expect(Scanned.all[0].icon).toBe("resources/icon.png");

		expect(Scanned.all[0].homepage).toBe("https://example.invalid");

		expect(Scanned.all[0].repository).toEqual({
			url: "https://example.invalid/repository",
		});

		expect(Scanned.all[0].bugs).toEqual({
			url: "https://example.invalid/issues",
		});
	});

	it("ResolveOut prefers LAND_VSCODE_OUT with the extension-host entry", () => {
		const Out = TempDir();

		Write(path.join(Out, Entry), "");

		SetEnv("LAND_VSCODE_OUT", Out);

		expect(ResolveOut()).toBe(Out);
	});
});

describe("Drive boundary", () => {
	function FakeRPC(): {
		Calls: Array<[string, string, any[]]>;

		RPC: any;
	} {
		const Calls: Array<[string, string, any[]]> = [];

		const Proxies = new Map<string, any>();

		const RPC = {
			getProxy: (Identifier: string) => {
				if (!Proxies.has(Identifier)) {
					Proxies.set(
						Identifier,

						new Proxy(
							{},

							{
								get(_Target, Property) {
									return (...Arguments: any[]) => {
										Calls.push([
											Identifier,

											String(Property),

											Arguments,
										]);

										return Promise.resolve();
									};
								},
							},
						),
					);
				}

				return Proxies.get(Identifier);
			},
		};

		return { Calls, RPC };
	}

	const ExtHostContext = {
		ExtHostConfiguration: "ExtHostConfigurationShape",

		ExtHostExtensionService: "ExtHostExtensionServiceShape",

		ExtHostWorkspace: "ExtHostWorkspaceShape",
	};

	const InitData = {
		extensions: {
			activationEvents: { "acme.alpha": ["onStartup"] },

			allExtensions: [{ name: "alpha" }],

			myExtensions: [{ value: "acme.alpha" }],

			versionId: 1,
		},
	};

	it("Drive calls the declared ExtHostContext methods in order", async () => {
		const { Calls, RPC } = FakeRPC();

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		await Drive(RPC, ExtHostContext, InitData, 0);

		expect(Calls.map(([Shape, Method]) => `${Shape}/${Method}`)).toEqual(
			DriveCalls.map(({ Shape, Method }) => `${Shape}/${Method}`),
		);

		expect(Calls[0]![2]).toEqual([null, 1, true]);

		expect(Calls[1]![2][0]).toEqual({
			application: { contents: {}, keys: [], overrides: [] },

			configurationScopes: [],

			defaults: { contents: {}, keys: [], overrides: [] },

			folders: [],

			policy: { contents: {}, keys: [], overrides: [] },

			userLocal: { contents: {}, keys: [], overrides: [] },

			userRemote: { contents: {}, keys: [], overrides: [] },

			workspace: { contents: {}, keys: [], overrides: [] },
		});

		expect(Calls[2]![1]).toBe("$acceptConfigurationChanged");

		expect(Calls[2]![2]).toEqual([
			ConfigurationData(),

			{ keys: [], overrides: [] },
		]);

		expect(Calls[3]![2][0]).toEqual({
			addActivationEvents: {},

			myToAdd: [],

			myToRemove: [],

			toAdd: [],

			toRemove: [],

			versionId: 1,
		});

		expect(Calls[4]![2]).toEqual(["*", 0]);
	});

	it("Drive sends an empty extension delta so the seeded registry keeps 95 unique extensions", async () => {
		const All = Array.from({ length: 95 }, (_Unused, Index) => ({
			extensionLocation: {
				path: `/extensions/ext${Index}`,
				scheme: "file",
			},

			identifier: {
				_lower: `vscode.ext${Index}`.toLowerCase(),

				value: `vscode.ext${Index}`,
			},

			name: `ext${Index}`,
		}));

		const Extensions = {
			activationEvents: Object.fromEntries(
				All.map((Extension) => [
					Extension.identifier.value,

					["onStartup"],
				]),
			),

			allExtensions: All,

			myExtensions: All.map((Extension) => Extension.identifier),

			versionId: 7,
		};

		const { Calls, RPC } = FakeRPC();

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		await Drive(RPC, ExtHostContext, { extensions: Extensions }, 0);

		const StartCall = Calls.find(
			([, Method]) => Method === "$startExtensionHost",
		);

		expect(StartCall).toBeDefined();

		const Delta = StartCall![2][0];

		expect(Delta.toAdd).toEqual([]);

		expect(Delta.toRemove).toEqual([]);

		expect(Delta.myToAdd).toEqual([]);

		expect(Delta.myToRemove).toEqual([]);

		expect(Delta.addActivationEvents).toEqual({});

		expect(Delta.versionId).toBe(7);

		// Model the vanilla `ExtHostExtensionService`: the constructor seeds
		// the global registry from `initData.extensions.allExtensions` and the
		// local registry from `myExtensions`; `applyExtensionsDelta` then
		// concatenates the old descriptions with `toAdd` inside
		// `ExtensionDescriptionRegistry.deltaExtensions`, where a repeated
		// identifier logs "is already registered" and is skipped.
		const Errors: string[] = [];

		const BuildRegistry = (Descriptions: any[]): Map<string, any> => {
			const Registry = new Map<string, any>();

			for (const Description of Descriptions) {
				if (Registry.has(Description.identifier.value)) {
					Errors.push(
						`Extension \`${Description.identifier.value}\` is already registered`,
					);

					continue;
				}

				Registry.set(Description.identifier.value, Description);
			}

			return Registry;
		};

		const Global = BuildRegistry(Extensions.allExtensions);

		const MyIDs = new Set(
			Extensions.myExtensions.map((Identifier) => Identifier.value),
		);

		const Local = BuildRegistry(
			Extensions.allExtensions.filter((Extension) =>
				MyIDs.has(Extension.identifier.value),
			),
		);

		expect(Errors).toEqual([]);

		expect(Global.size).toBe(95);

		expect(Local.size).toBe(95);

		const NextGlobal = BuildRegistry(
			[...Global.values()].concat(Delta.toAdd),
		);

		const NextMyIDs = new Set<string>([...Local.keys()]);

		for (const Identifier of Delta.myToRemove) {
			NextMyIDs.delete(Identifier.value);
		}

		for (const Identifier of Delta.myToAdd) {
			NextMyIDs.add(Identifier.value);
		}

		const NextLocal = new Map(
			[...NextGlobal].filter(([Key]) => NextMyIDs.has(Key)),
		);

		expect(Errors).toEqual([]);

		expect(NextGlobal.size).toBe(95);

		expect(NextLocal.size).toBe(95);
	});

	it("empty LAND_ACTIVATE_EVENT skips $activateByEvent", async () => {
		const { Calls, RPC } = FakeRPC();

		SetEnv("LAND_ACTIVATE_EVENT", "");

		await Drive(RPC, ExtHostContext, InitData, 0);

		expect(Calls).toHaveLength(4);

		expect(Calls.map(([, Method]) => Method)).not.toContain(
			"$activateByEvent",
		);
	});

	it("Drive initializes configuration from InitData.landConfiguration", async () => {
		const { Calls, RPC } = FakeRPC();

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		await Drive(
			RPC,

			ExtHostContext,

			{
				...InitData,

				landConfiguration: {
					defaults: {
						contents: { editor: { fontSize: 14 } },

						keys: ["editor.fontSize"],

						overrides: [],
					},

					userLocal: {
						contents: { "editor.tabSize": 2 },

						keys: ["editor.tabSize"],

						overrides: [],
					},
				},
			},

			0,
		);

		const Data = Calls[1]![2][0];

		expect(Calls[1]![1]).toBe("$initializeConfiguration");

		expect(Data.defaults.contents).toEqual({
			editor: { fontSize: 14 },
		});

		expect(Data.userLocal.contents).toEqual({ "editor.tabSize": 2 });

		expect(Data.workspace).toEqual({
			contents: {},
			keys: [],
			overrides: [],
		});

		expect(Data.configurationScopes).toEqual([]);

		expect(Calls[2]![1]).toBe("$acceptConfigurationChanged");

		expect(Calls[2]![2][0]).toEqual(Data);

		expect(Calls[2]![2][1]).toEqual({ keys: [], overrides: [] });
	});

	it("Drive default delay is LatencyBudgets.DriveDefaultMs and schedules no timer", async () => {
		const { Calls, RPC } = FakeRPC();

		const Clock = CreateManualClock(0, 0);

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		SetEnv("LAND_DRIVE_DELAY_MS", undefined);

		expect(LatencyBudgets.DriveDefaultMs).toBe(0);

		await Drive(RPC, ExtHostContext, InitData, undefined, Clock);

		// Readiness is the `Initialized` handshake, not a settle timer: the
		// default path must never schedule or wait on a clock timer.
		expect(Clock.PendingTimers()).toBe(0);

		expect(Clock.Uptime()).toBe(0);

		expect(Calls.map(([Shape, Method]) => `${Shape}/${Method}`)).toEqual(
			DriveCalls.map(({ Shape, Method }) => `${Shape}/${Method}`),
		);
	});

	it("Drive waits for an explicit Delay on the injected Clock after seeding the snapshot", async () => {
		const { Calls, RPC } = FakeRPC();

		const Clock = CreateManualClock(0, 0);

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		SetEnv("LAND_DRIVE_DELAY_MS", undefined);

		const Described = {
			...InitData,

			extensions: {
				...InitData.extensions,

				allExtensions: [
					{
						identifier: { value: "acme.alpha" },

						name: "alpha",
					},
				],
			},
		};

		const Driven = Drive(RPC, ExtHostContext, Described, 50, Clock);

		// The `$getExtension` snapshot is seeded before the wait so the ext host
		// can resolve descriptions while it starts.
		expect(ExtensionDescriptionOf("acme.alpha")?.name).toBe("alpha");

		expect(Calls).toEqual([]);

		expect(Clock.PendingTimers()).toBe(1);

		Clock.Advance(49);

		await Promise.resolve();

		expect(Calls).toEqual([]);

		Clock.Advance(1);

		await Driven;

		expect(Clock.PendingTimers()).toBe(0);

		expect(Calls.map(([Shape, Method]) => `${Shape}/${Method}`)).toEqual(
			DriveCalls.map(({ Shape, Method }) => `${Shape}/${Method}`),
		);
	});

	it("Drive uses LAND_DRIVE_DELAY_MS when Delay is omitted", async () => {
		const { Calls, RPC } = FakeRPC();

		const Clock = CreateManualClock(0, 0);

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		SetEnv("LAND_DRIVE_DELAY_MS", "25");

		const Driven = Drive(RPC, ExtHostContext, InitData, undefined, Clock);

		expect(Calls).toEqual([]);

		expect(Clock.PendingTimers()).toBe(1);

		Clock.Advance(25);

		await Driven;

		expect(Calls.map(([Shape, Method]) => `${Shape}/${Method}`)).toEqual(
			DriveCalls.map(({ Shape, Method }) => `${Shape}/${Method}`),
		);
	});

	it("Drive skips every RPC call when an explicit wait is cancelled", async () => {
		const { Calls, RPC } = FakeRPC();

		const Clock = CreateManualClock(0, 0);

		const Controller = new AbortController();

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		SetEnv("LAND_DRIVE_DELAY_MS", undefined);

		const Driven = Drive(
			RPC,

			ExtHostContext,

			InitData,

			50,

			Clock,

			Controller.Signal,
		);

		expect(Clock.PendingTimers()).toBe(1);

		Controller.abort();

		await Driven;

		expect(Clock.PendingTimers()).toBe(0);

		expect(Calls).toEqual([]);
	});

	it("Drive proceeds in order when the injected Clock cannot schedule timers", async () => {
		const { Calls, RPC } = FakeRPC();

		const Manual = CreateManualClock(0, 0);

		const Clock = {
			...Manual,

			SupportsTimers: () => false,
		};

		SetEnv("LAND_ACTIVATE_EVENT", undefined);

		await Drive(RPC, ExtHostContext, InitData, 300, Clock);

		expect(Calls.map(([Shape, Method]) => `${Shape}/${Method}`)).toEqual(
			DriveCalls.map(({ Shape, Method }) => `${Shape}/${Method}`),
		);
	});

	it("VerifyCommit rejects a commit mismatch and accepts absent commits", () => {
		const Dir = TempDir();

		Write(
			path.join(Dir, "product.json"),

			JSON.stringify({ commit: "abc" }),
		);

		expect(() => VerifyCommit({ commit: "abc" }, Dir)).not.toThrow();

		expect(() => VerifyCommit({ commit: "def" }, Dir)).toThrow(
			"Cocoon:InitData:VersionMismatch:def:abc",
		);

		expect(() => VerifyCommit({}, Dir)).not.toThrow();

		const Empty = TempDir();

		expect(() => VerifyCommit({ commit: "def" }, Empty)).not.toThrow();

		fs.rmSync(Dir, { force: true, recursive: true });

		fs.rmSync(Empty, { force: true, recursive: true });
	});

	it("VerifyPackaging requires ESM and an out/ main", () => {
		const Dir = TempDir();

		Write(
			path.join(Dir, "package.json"),

			JSON.stringify({ main: "./out/main.js", type: "module" }),
		);

		expect(() => VerifyPackaging(Dir)).not.toThrow();

		Write(
			path.join(Dir, "package.json"),

			JSON.stringify({ main: "./out/main.js", type: "commonjs" }),
		);

		expect(() => VerifyPackaging(Dir)).toThrow("Cocoon:Packaging:Esm:");

		Write(
			path.join(Dir, "package.json"),

			JSON.stringify({ main: "./main.js", type: "module" }),
		);

		expect(() => VerifyPackaging(Dir)).toThrow("Cocoon:Packaging:Main:");

		fs.rmSync(Dir, { force: true, recursive: true });

		const Empty = TempDir();

		expect(() => VerifyPackaging(Empty)).not.toThrow();

		fs.rmSync(Empty, { force: true, recursive: true });
	});

	it("ConfigurationInspect returns the vanilla inspect shape", () => {
		const Data = {
			...ConfigurationData(),

			defaults: {
				contents: { "editor.fontSize": 12 },
				keys: [],
				overrides: [],
			},

			userLocal: {
				contents: { "editor.fontSize": 14 },
				keys: [],
				overrides: [],
			},

			workspace: {
				contents: { "editor.fontSize": 16 },
				keys: [],
				overrides: [],
			},
		};

		expect(ConfigurationInspect("editor.fontSize", Data)).toEqual({
			defaultValue: 12,

			memoryValue: undefined,

			userValue: 14,

			value: 16,

			workspaceFolderValue: undefined,

			workspaceValue: 16,
		});

		expect(
			ConfigurationInspect("editor.fontSize", {
				...Data,

				memory: {
					contents: { "editor.fontSize": 18 },
					keys: [],
					overrides: [],
				},

				workspaceFolder: {
					contents: { "editor.fontSize": 17 },

					keys: [],

					overrides: [],
				},
			}).value,
		).toBe(18);

		expect(ConfigurationInspect("missing.key", Data)).toEqual({
			defaultValue: undefined,

			memoryValue: undefined,

			userValue: undefined,

			value: undefined,

			workspaceFolderValue: undefined,

			workspaceValue: undefined,
		});
	});

	it("ConfigurationInspect walks nested contents and keeps flat fallback", () => {
		expect(
			ConfigurationInspect("editor.fontSize", {
				...ConfigurationData(),

				defaults: {
					contents: { editor: { fontSize: 12 } },

					keys: ["editor.fontSize"],

					overrides: [],
				},

				workspace: {
					contents: { editor: { fontSize: 16 } },

					keys: ["editor.fontSize"],

					overrides: [],
				},
			}),
		).toMatchObject({
			defaultValue: 12,

			value: 16,

			workspaceValue: 16,
		});

		expect(
			ConfigurationInspect("editor.fontSize", {
				...ConfigurationData(),

				defaults: {
					contents: { "editor.fontSize": 12 },

					keys: ["editor.fontSize"],

					overrides: [],
				},
			}).value,
		).toBe(12);
	});

	it("ApplyConfigurationChange sends the vanilla accept call", async () => {
		const { Calls, RPC } = FakeRPC();

		const Data = { ...ConfigurationData(), folders: ["/work"] };

		await ApplyConfigurationChange(RPC, ExtHostContext, Data, {
			keys: ["editor.fontSize"],

			overrides: [{ identifier: "typescript" }],
		});

		expect(Calls).toEqual([
			[
				"ExtHostConfigurationShape",

				"$acceptConfigurationChanged",

				[
					Data,

					{
						keys: ["editor.fontSize"],

						overrides: [{ identifier: "typescript" }],
					},
				],
			],
		]);
	});

	it("Drive applies LAND_EXTENSION_DELTA_FILE after activation", async () => {
		const Dir = TempDir();

		const File = path.join(Dir, "delta.json");

		Write(
			File,

			JSON.stringify({
				activationEvents: { "next.extension": ["onStartup"] },

				allExtensions: [{ name: "alpha" }, { name: "next" }],

				myExtensions: [{ value: "acme.alpha" }, { value: "next" }],

				versionId: 1,
			}),
		);

		SetEnv("LAND_EXTENSION_DELTA_FILE", File);

		try {
			const { Calls, RPC } = FakeRPC();

			await Drive(RPC, ExtHostContext, InitData, 0);

			expect(Calls.at(-1)![1]).toBe("$deltaExtensions");

			expect(Calls.at(-1)![2][0]).toMatchObject({
				addActivationEvents: { "next.extension": ["onStartup"] },

				toAdd: [{ name: "next" }],

				versionId: 2,
			});
		} finally {
			SetEnv("LAND_EXTENSION_DELTA_FILE", undefined);

			fs.rmSync(Dir, { force: true, recursive: true });
		}
	});

	it("ExtensionDelta computes the vanilla delta and ApplyExtensionDelta sends it", async () => {
		expect(DeltaCalls).toEqual([
			{
				Method: "$deltaExtensions",
				Shape: "ExtHostExtensionServiceShape",
			},
		]);

		const Previous = {
			activationEvents: {},

			allExtensions: [
				{ identifier: { id: "a.one" } },

				{ identifier: { id: "b.two" } },
			],

			myExtensions: [{ identifier: { id: "a.one" } }],

			versionId: 1,
		};

		const Next = {
			activationEvents: { "c.three": ["onStartup"] },

			allExtensions: [
				{ identifier: { id: "b.two" } },

				{ identifier: { id: "c.three" } },
			],

			myExtensions: [{ identifier: { id: "c.three" } }],

			versionId: 1,
		};

		const Delta = ExtensionDelta(Previous, Next);

		expect(Delta).toEqual({
			addActivationEvents: { "c.three": ["onStartup"] },

			myToAdd: [{ identifier: { id: "c.three" } }],

			myToRemove: [{ identifier: { id: "a.one" } }],

			toAdd: [{ identifier: { id: "c.three" } }],

			toRemove: [{ identifier: { id: "a.one" } }],

			versionId: 2,
		});

		const { Calls, RPC } = FakeRPC();

		await ApplyExtensionDelta(RPC, ExtHostContext, Previous, Next);

		expect(Calls).toEqual([
			["ExtHostExtensionServiceShape", "$deltaExtensions", [Delta]],
		]);
	});

	it("ResolveLanguage mirrors Mountain's normalization and env precedence", () => {
		SetEnv(
			"VSCODE_NLS_CONFIG",

			JSON.stringify({ resolvedLanguage: "zh-TW" }),
		);

		SetEnv("VSLANG", "fr");

		SetEnv("LC_ALL", "de_DE.UTF-8");

		SetEnv("LANG", "es_ES.UTF-8");

		expect(ResolveLanguage()).toBe("zh-tw");

		expect(ResolveLanguage("pt_BR")).toBe("pt-br");

		expect(ResolveLanguage("C")).toBe("en");

		expect(NormalizeLanguage("zh-Hant-HK")).toBe("zh-tw");

		SetEnv("VSCODE_NLS_CONFIG", "not-json");

		expect(ResolveLanguage()).toBe("fr");

		SetEnv("VSLANG", undefined);

		expect(ResolveLanguage()).toBe("de");

		SetEnv("LC_ALL", undefined);

		expect(ResolveLanguage()).toBe("es");

		SetEnv("LANG", undefined);

		expect(ResolveLanguage()).toBe("en");
	});

	it("ResolveURIScheme prefers ProductURLProtocol and validates the scheme", () => {
		SetEnv("ProductURLProtocol", "Land-App");

		expect(ResolveURIScheme({ urlProtocol: "vscode" })).toBe("land-app");

		SetEnv("ProductURLProtocol", "");

		expect(ResolveURIScheme({ urlProtocol: "vscode" })).toBe("vscode");

		expect(ResolveURIScheme({})).toBe("fiddee");

		expect(ResolveURIScheme({ urlProtocol: "1bad" })).toBe("fiddee");
	});

	it("BuildInitData resolves appLanguage/appUriScheme and advances the lifecycle", () => {
		const Root = TempDir();

		const Out = path.join(Root, "out");

		Write(
			path.join(Out, "product.json"),

			JSON.stringify({
				nameLong: "Land Test",

				urlProtocol: "land",

				version: "1.0.0",
			}),
		);

		SetEnv("LAND_INIT_DATA_FILE", undefined);

		SetEnv("LAND_STORAGE_HOME", path.join(Root, "storage"));

		SetEnv("LAND_LOGS_DIR", path.join(Root, "logs"));

		SetEnv("VSCODE_NLS_CONFIG", JSON.stringify({ resolvedLanguage: "fr" }));

		SetEnv("ProductURLProtocol", undefined);

		const Lifecycle = CreateInitDataLifecycle();

		const Data = BuildInitData(Out, Lifecycle);

		expect(Data.environment.appLanguage).toBe("fr");

		expect(Data.environment.appUriScheme).toBe("land");

		expect(Lifecycle.Transitions()).toEqual([
			"InitDataBuilt",

			"LanguageResolved",

			"URISchemeResolved",

			"Delivered",
		]);

		expect(() => Lifecycle.Advance()).toThrow(
			"Cocoon:InitData:InvalidTransition:Delivered",
		);
	});
});
