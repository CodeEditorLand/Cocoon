import type { BuildOptions } from "esbuild";

import TargetConfig from "../Target/Config.js";

const Merge = (await import("deepmerge-ts")).deepmergeCustom({
	mergeArrays: false,
});

export default async (Current: BuildOptions): Promise<BuildOptions> =>
	Merge(await TargetConfig(Current), {
		allowOverwrite: true,
		bundle: true,
		external: [
			"@playform/build",
			"vscode",
			"electron",
			"@effect/*",
			"@grpc/grpc-js",
			"@grpc/proto-loader",
			"google-protobuf",
			"protobufjs",
			"node:*",
		],
		outbase: "Target",
		plugins: [],
		tsconfig: "Configuration/tsconfig/Target/Compile.json",
	}) as unknown as BuildOptions;
