/**
 * # Cocoon/Test/NormalizeExtension.test.ts: extension metadata parity for the vanilla extension host.
 *
 * @module Test/NormalizeExtension
 *
 * ## Contract
 *
 * - Every PascalCase field Mountain's `ExtensionDescriptionStateDTO` can emit
 *   is renamed to the camelCase key VS Code's `IExtensionDescription` reads,
 *   and the PascalCase alias is removed.
 * - `ModuleType`/`moduleType` become `type`; `PublisherID` becomes
 *   `publisherId`; `UUID` becomes `uuid`; `Identifier` becomes the
 *   `{ value, _lower }` object; `ContributionRows` becomes
 *   `contributionRows`.
 * - `activationEvents` is consumed from the normalized
 *   `contributionRows.activationEvents` row produced by the shared
 *   `Hosted::ExtensionManifest` normalizer; Cocoon has no local
 *   terminal-profile derivation.
 * - A camelCase DTO payload passes through unchanged and normalisation is
 *   idempotent.
 */

import { describe, expect, it } from "vitest";

import NormalizeExtension from "../Source/Protocol/InitData/Function/Normalize/NormalizeExtension.js";

/** One complete PascalCase DTO description. */
const PascalCase = {

	AIKey: "ai-key",

	ActivationEvents: ["onStartupFinished"],

	Browser: "./out/browser.js",

	Bugs: { url: "https://example.invalid/git/issues" },

	Capabilities: { untrustedWorkspaces: { supported: "limited" } },

	Categories: ["SCM Providers"],

	Contributes: { languages: [{ id: "git-commit" }] },

	Description: "Git integration",

	DisplayName: "Git",

	EnabledAPIProposals: ["workspaceFolderLocations"],

	Engines: { vscode: "^1.80.0" },

	ExtensionDependencies: ["vscode.other"],

	ExtensionKind: ["workspace"],

	ExtensionLocation: { path: "/ext/git", scheme: "file" },

	ExtensionPack: [],

	HasPreReleaseVersion: true,

	Homepage: "https://example.invalid/git",

	Icon: "resources/icon.png",

	Identifier: { uuid: "uuid-1", value: "vscode.git" },

	InstalledTimestamp: 1234,

	IsApplicationScoped: false,

	IsBuiltin: true,

	IsMachineScoped: true,

	IsUnderDevelopment: false,

	IsWorkspaceScoped: false,

	Keywords: ["git"],

	License: "MIT",

	Main: "./out/main.js",

	ModuleType: "module",

	Name: "git",

	Pinned: false,

	PreRelease: true,

	Publisher: "vscode",

	PublisherID: "pub-1",

	Repository: { url: "https://example.invalid/git" },

	Source: "vsix",

	TargetPlatform: "win32-x64",

	UUID: "uuid-1",

	Validations: [{ scheme: "file" }],

	Version: "1.0.0",
};

describe("NormalizeExtension", () => {
	it("renames every PascalCase DTO field to the camelCase VS Code key", () => {
		const Out = NormalizeExtension(PascalCase);

		expect(Out.identifier).toEqual({
			_lower: "vscode.git",
			uuid: "uuid-1",
			value: "vscode.git",
		});

		expect(Out.name).toBe("git");

		expect(Out.version).toBe("1.0.0");

		expect(Out.publisher).toBe("vscode");

		expect(Out.engines).toEqual({ vscode: "^1.80.0" });

		expect(Out.enabledApiProposals).toEqual(["workspaceFolderLocations"]);

		expect(Out.main).toBe("./out/main.js");

		expect(Out.browser).toBe("./out/browser.js");

		expect(Out.type).toBe("module");

		expect(Out.isBuiltin).toBe(true);

		expect(Out.isUnderDevelopment).toBe(false);

		expect(Out.extensionLocation.scheme).toBe("file");

		expect(Out.activationEvents).toEqual(["onStartupFinished"]);

		expect(Out.contributes).toEqual({ languages: [{ id: "git-commit" }] });

		expect(Out.categories).toEqual(["SCM Providers"]);

		expect(Out.displayName).toBe("Git");

		expect(Out.description).toBe("Git integration");

		expect(Out.keywords).toEqual(["git"]);

		expect(Out.repository).toEqual({
			url: "https://example.invalid/git",
		});

		expect(Out.bugs).toEqual({
			url: "https://example.invalid/git/issues",
		});

		expect(Out.homepage).toBe("https://example.invalid/git");

		expect(Out.license).toBe("MIT");

		expect(Out.icon).toBe("resources/icon.png");

		expect(Out.aiKey).toBe("ai-key");

		expect(Out.extensionKind).toEqual(["workspace"]);

		expect(Out.capabilities).toEqual({
			untrustedWorkspaces: { supported: "limited" },
		});

		expect(Out.extensionDependencies).toEqual(["vscode.other"]);

		expect(Out.extensionPack).toEqual([]);

		expect(Out.targetPlatform).toBe("win32-x64");

		expect(Out.preRelease).toBe(true);

		expect(Out.pinned).toBe(false);

		expect(Out.isApplicationScoped).toBe(false);

		expect(Out.isMachineScoped).toBe(true);

		expect(Out.isWorkspaceScoped).toBe(false);

		expect(Out.hasPreReleaseVersion).toBe(true);

		expect(Out.installedTimestamp).toBe(1234);

		expect(Out.source).toBe("vsix");

		expect(Out.publisherId).toBe("pub-1");

		expect(Out.uuid).toBe("uuid-1");

		expect(Out.validations).toEqual([{ scheme: "file" }]);

		for (const Key of [
			"Identifier",

			"Name",

			"Publisher",

			"ModuleType",

			"moduleType",

			"PublisherID",

			"UUID",

			"EnabledAPIProposals",

			"ExtensionLocation",
		]) {
			expect(Out[Key]).toBeUndefined();
		}
	});

	it("keeps a camelCase DTO payload and is idempotent", () => {
		const Camel = {
			contributes: { languages: [{ id: "git-commit" }] },
			enabledApiProposals: ["workspaceFolderLocations"],
			extensionKind: ["workspace"],
			extensionLocation: { path: "/ext/git", scheme: "file" },
			identifier: { _lower: "vscode.git", value: "vscode.git" },
			isBuiltin: true,
			isUnderDevelopment: false,
			moduleType: "module",
			name: "git",
			publisher: "vscode",
			publisherId: "pub-1",
			targetPlatform: "win32-x64",
			type: "module",
			uuid: "uuid-1",
			version: "1.0.0",
		};

		const Once = NormalizeExtension(Camel);

		expect(Once.type).toBe("module");

		expect(Once.moduleType).toBeUndefined();

		expect(Once.enabledApiProposals).toEqual(["workspaceFolderLocations"]);

		expect(Once.extensionKind).toEqual(["workspace"]);

		expect(Once.targetPlatform).toBe("win32-x64");

		expect(Once.publisherId).toBe("pub-1");

		expect(Once.uuid).toBe("uuid-1");

		expect(Once.activationEvents).toEqual([]);

		expect(NormalizeExtension(Once)).toEqual(Once);
	});

	it("maps the older moduleType spelling to type and tolerates non-objects", () => {
		const Out = NormalizeExtension({
			moduleType: "commonjs",
			name: "x",
			publisher: "p",
		});

		expect(Out.type).toBe("commonjs");

		expect(Out.moduleType).toBeUndefined();

		expect(Out.identifier).toEqual({
			_lower: "p.x",
			value: "p.x",
		});

		expect(NormalizeExtension(null)).toBeNull();

		expect(NormalizeExtension(undefined)).toBeUndefined();
	});

	it("consumes normalized activation events from contributionRows", () => {
		const Out = NormalizeExtension({
			ContributionRows: {
				activationEvents: [
					"onCommand:acme.cmd",
					"onDebugResolve:node",
					"onTerminalProfile:extension.js-debug.debugTerminal",
				],
			},
			activationEvents: ["onDebugResolve:node"],
			contributes: {
				terminal: {
					profiles: [
						{ id: "extension.js-debug.debugTerminal" },
						{ title: "missing id" },
					],
				},
			},
			identifier: "ms-vscode.js-debug",
		});

		expect(Out.contributionRows.activationEvents).toEqual([
			"onCommand:acme.cmd",

			"onDebugResolve:node",

			"onTerminalProfile:extension.js-debug.debugTerminal",
		]);

		expect(Out.activationEvents).toEqual([
			"onCommand:acme.cmd",

			"onDebugResolve:node",

			"onTerminalProfile:extension.js-debug.debugTerminal",
		]);
	});

	it("does not derive terminal-profile events from raw contributes", () => {
		const Out = NormalizeExtension({
			activationEvents: ["onDebugResolve:node"],
			contributes: {
				terminal: {
					profiles: [{ id: "extension.js-debug.debugTerminal" }],
				},
			},
			identifier: "ms-vscode.js-debug",
		});

		expect(Out.activationEvents).toEqual(["onDebugResolve:node"]);
	});
});
