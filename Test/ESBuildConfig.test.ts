/**
 * # Cocoon/Test/ESBuildConfig.test.ts: ESBuild config boundary gates.
 *
 * @module Test/ESBuildConfig
 *
 * ## Contract
 *
 * - `Environment flags read development and explicit true values`: `On` is true
 *   for `NODE_ENV=development` or `TAURI_ENV_DEBUG=true`; `Clean`/`Bundle`/
 *   `Compile` are true only for the exact string `"true"`.
 * - `Base config selects development or production options`: format `esm`,
 *   platform `node`, target `esnext`, `outbase`/`outdir`/`tsconfig`, `.json`/
 *   `.sh` copy loaders; development sets `sourcemap`, `keepNames`, `metafile`,
 *   `legalComments: "inline"`, `logLevel: "debug"`, no `drop`; production sets
 *   `minify`, `drop: ["debugger"]`, `legalComments: "none"`, `logLevel: "info"`;
 *   `Bundle=true` sets `bundle`.
 * - `Bootstrap config inlines npm dependencies`: `bundle: true`, single
 *   `Main.ts` entry, `external` only `node:*`/`vscode`/`electron`, `outbase`/
 *   `outdir` bootstrap paths, `banner.js` defines `__cjsRequire` and `require`,
 *   `define["process.env.NODE_ENV"]` is `"development"` or `"production"`,
 *   `legalComments: "none"`, `treeShaking: true`.
 * - `Target config merges base with target overrides`: `outdir: "Target"`,
 *   `outbase: "Source"`, `platform: "node"`, `entryPoints` array,
 *   `CocoonEsbuildDefine` JSON merged into `define`, production drops
 *   `console` (base + target `drop` arrays concatenate to
 *   `["debugger","debugger","console"]`), `Bundle=true` adds `packages:
 *   "external"` and the external list, `Compile=true` adds the `Compile` plugin.
 * - `Compile config merges target with compile overrides`: `allowOverwrite:
 *   true`, `bundle: true`, `outbase: "Target"`, `plugins: []`, compile
 *   `tsconfig`, and `external` is the compile list only (arrays replaced, not
 *   concatenated).
 * - `MUST` restore `process.env` and the module registry after every test.
 *
 * ## Limits
 *
 * - Imports the real `@codeeditorland/wind/Configuration/Defines.js` and
 *   `@playform/build/Target/Function/Entry.js` from `node_modules`; a missing
 *   workspace dependency fails the gate rather than skipping.
 * - Does not run esbuild or verify emitted files.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

const SavedEnv = new Map<string, string | undefined>();

function SetEnv(Key: string, Value: string | undefined): void {
	if (!SavedEnv.has(Key)) SavedEnv.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
}

afterEach(() => {
	for (const [Key, Value] of SavedEnv) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	SavedEnv.clear();

	vi.resetModules();
});

async function ImportConfig(
	Loader: () => Promise<any>,
	Env: Record<string, string | undefined>,
): Promise<any> {
	for (const Key of [
		"NODE_ENV",
		"TAURI_ENV_DEBUG",
		"Clean",
		"Bundle",
		"Compile",
		"CocoonEsbuildDefine",
	]) {
		SetEnv(Key, Env[Key]);
	}

	vi.resetModules();

	return Loader();
}

const Constant = () =>
	import("../Source/Configuration/ESBuild/Constant/Environment/Constant.js");

const BaseConfig = () =>
	import("../Source/Configuration/ESBuild/Config/Base/Config.js");

const BootstrapConfig = () =>
	import("../Source/Configuration/ESBuild/Config/Bootstrap/Config.js");

const TargetConfig = () =>
	import("../Source/Configuration/ESBuild/Config/Target/Config.js");

const CompileConfig = () =>
	import("../Source/Configuration/ESBuild/Config/Compile/Config.js");

describe("ESBuild config boundaries", () => {
	it("Environment flags read development and explicit true values", async () => {
		const Dev = await ImportConfig(Constant, {
			Clean: "true",

			NODE_ENV: "development",
		});

		expect(Dev.On).toBe(true);

		expect(Dev.Clean).toBe(true);

		expect(Dev.Bundle).toBe(false);

		expect(Dev.Compile).toBe(false);

		const Tauri = await ImportConfig(Constant, {
			Bundle: "true",

			Clean: "1",

			Compile: "true",

			NODE_ENV: "production",

			TAURI_ENV_DEBUG: "true",
		});

		expect(Tauri.On).toBe(true);

		expect(Tauri.Clean).toBe(false);

		expect(Tauri.Bundle).toBe(true);

		expect(Tauri.Compile).toBe(true);
	});

	it("Base config selects development or production options", async () => {
		const Dev = (
			await ImportConfig(BaseConfig, {
				Bundle: undefined,

				NODE_ENV: "development",
			})
		).default;

		expect(Dev.format).toBe("esm");

		expect(Dev.platform).toBe("node");

		expect(Dev.target).toBe("esnext");

		expect(Dev.outbase).toBe("Source/Configuration");

		expect(Dev.outdir).toBe("Configuration");

		expect(Dev.tsconfig).toBe("tsconfig.json");

		expect(Dev.loader).toEqual({ ".json": "copy", ".sh": "copy" });

		expect(Dev.sourcemap).toBe(true);

		expect(Dev.keepNames).toBe(true);

		expect(Dev.metafile).toBe(true);

		expect(Dev.legalComments).toBe("inline");

		expect(Dev.logLevel).toBe("debug");

		expect(Dev.minify).toBe(false);

		expect(Dev.drop).toEqual([]);

		expect(Dev.ignoreAnnotations).toBe(false);

		expect(Dev.bundle).toBe(false);

		const Prod = (
			await ImportConfig(BaseConfig, {
				Bundle: "true",

				NODE_ENV: "production",
			})
		).default;

		expect(Prod.sourcemap).toBe(false);

		expect(Prod.keepNames).toBe(false);

		expect(Prod.metafile).toBe(false);

		expect(Prod.legalComments).toBe("none");

		expect(Prod.logLevel).toBe("info");

		expect(Prod.minify).toBe(true);

		expect(Prod.drop).toEqual(["debugger"]);

		expect(Prod.ignoreAnnotations).toBe(true);

		expect(Prod.bundle).toBe(true);
	});

	it("Bootstrap config inlines npm dependencies", async () => {
		const Dev = (
			await ImportConfig(BootstrapConfig, {
				NODE_ENV: "development",
			})
		).default;

		expect(Dev.bundle).toBe(true);

		expect(Dev.entryPoints).toEqual([
			"Source/Bootstrap/Implementation/Cocoon/Main.ts",
		]);

		expect(Dev.external).toEqual(["node:*", "vscode", "electron"]);

		expect(Dev.outbase).toBe("Source/Bootstrap/Implementation/Cocoon");

		expect(Dev.outdir).toBe("Target/Bootstrap/Implementation/Cocoon");

		expect(Dev.format).toBe("esm");

		expect(Dev.platform).toBe("node");

		expect(Dev.target).toBe("esnext");

		expect(Dev.banner.js).toContain("__cjsRequire");

		expect(Dev.banner.js).toContain("const require =");

		expect(Dev.define["process.env.NODE_ENV"]).toBe('"development"');

		expect(Dev.legalComments).toBe("none");

		expect(Dev.treeShaking).toBe(true);

		expect(Dev.logLevel).toBe("debug");

		expect(Dev.sourcemap).toBe(true);

		expect(Dev.minify).toBe(false);

		const Prod = (
			await ImportConfig(BootstrapConfig, {
				NODE_ENV: "production",
			})
		).default;

		expect(Prod.define["process.env.NODE_ENV"]).toBe('"production"');

		expect(Prod.logLevel).toBe("info");

		expect(Prod.sourcemap).toBe(false);

		expect(Prod.minify).toBe(true);

		expect(Prod.drop).toEqual(["debugger"]);
	});

	it("Target config merges base with target overrides", async () => {
		const Tier = JSON.stringify({ __LandTier_Test__: '"x"' });

		const Dev = await (
			await ImportConfig(TargetConfig, {
				Bundle: undefined,

				CocoonEsbuildDefine: Tier,

				NODE_ENV: "development",
			})
		).default({ plugins: [] });

		expect(Dev.outdir).toBe("Target");

		expect(Dev.outbase).toBe("Source");

		expect(Dev.platform).toBe("node");

		expect(Array.isArray(Dev.entryPoints)).toBe(true);

		expect(Dev.treeShaking).toBe(false);

		expect(Dev.drop).toEqual([]);

		expect(Dev.define["__LandTier_Test__"]).toBe('"x"');

		expect(
			(Dev.plugins as Array<{ name: string }>).some(
				(Plugin) => Plugin.name === "Target",
			),
		).toBe(true);

		const Prod = await (
			await ImportConfig(TargetConfig, {
				Bundle: "true",

				Compile: "true",

				NODE_ENV: "production",
			})
		).default({ plugins: [] });

		expect(Prod.drop).toEqual(["debugger", "debugger", "console"]);

		expect(Prod.treeShaking).toBe(true);

		expect(Prod.packages).toBe("external");

		expect(Prod.external).toContain("@playform/build");

		expect(Prod.external).toContain("node:*");

		expect(
			(Prod.plugins as Array<{ name: string }>).some(
				(Plugin) => Plugin.name === "Compile",
			),
		).toBe(true);
	});

	it("Compile config merges target with compile overrides", async () => {
		const Compile = (
			await ImportConfig(CompileConfig, {
				Bundle: "true",

				NODE_ENV: "production",
			})
		).default;

		const Merged = await Compile({ plugins: [] });

		expect(Merged.allowOverwrite).toBe(true);

		expect(Merged.bundle).toBe(true);

		expect(Merged.outbase).toBe("Target");

		expect(Merged.plugins).toEqual([]);

		expect(Merged.tsconfig).toBe(
			"Configuration/tsconfig/Target/Compile.json",
		);

		expect(Merged.external).toEqual([
			"@playform/build",

			"vscode",

			"electron",

			"@effect/*",

			"@grpc/grpc-js",

			"@grpc/proto-loader",

			"google-protobuf",

			"protobufjs",

			"node:*",
		]);
	});
});