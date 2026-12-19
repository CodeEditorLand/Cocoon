import type { BuildOptions } from "esbuild";

import * as Environment from "../../Constant/Environment/Constant.js";

export default {
	assetNames: "Asset/[name]-[hash]",

	bundle: Environment.Bundle,

	color: true,

	drop: Environment.On ? [] : ["debugger"],

	format: "esm",

	ignoreAnnotations: !Environment.On,

	keepNames: Environment.On,

	legalComments: Environment.On ? "inline" : "none",

	loader: {
		".json": "copy",

		".sh": "copy",
	},

	logLevel: Environment.On ? "debug" : "info",

	metafile: Environment.On,

	minify: !Environment.On,

	outbase: "Source/Configuration",

	outdir: "Configuration",

	platform: "node",

	plugins: [
		{
			name: "Target",

			// @ts-ignore
			setup({ onStart, initialOptions: { outdir } }) {
				switch (true) {
					case Environment.Clean === true:
						onStart(async () => {
							try {
								outdir
									? await (
											await import("node:fs/promises")
										).rm(outdir, {
											recursive: true,
										})
									: {};
							} catch (_Error) {
								console.log(_Error);
							}
						});

						break;

					default:
						break;
				}
			},
		},
	],

	sourcemap: Environment.On,

	target: "esnext",

	tsconfig: "tsconfig.json",

	write: true,
} as unknown as BuildOptions;
