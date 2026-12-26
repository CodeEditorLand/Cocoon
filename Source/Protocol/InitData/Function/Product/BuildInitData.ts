/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/BuildInitData.ts: builds the ExtHostInitData payload for the hosted extension host.
 *
 * @module Protocol/InitData/Function/Product/BuildInitData
 */

import crypto from "node:crypto";

import fs from "node:fs";

import os from "node:os";

import path from "node:path";

import type InitDataLifecycle from "../../Interface/InitDataLifecycle.js";

import ResolveLanguage from "../Language/ResolveLanguage.js";

import CreateInitDataLifecycle from "../Lifecycle/CreateInitDataLifecycle.js";

import ResolveInitDataEnvironment from "../Lifecycle/ResolveInitDataEnvironment.js";

import ResolveURIScheme from "../URI/ResolveURIScheme.js";

import URI from "../URI/URI.js";

import ReadInitDataFile from "./ReadInitDataFile.js";

import ResolveProduct from "./ResolveProduct.js";

import ScanExtensions from "./ScanExtensions.js";

/** Builds the `ExtHostInitData` payload for the hosted extension host. */
export default (
	Out: string,

	Lifecycle: InitDataLifecycle = CreateInitDataLifecycle(),
): any => {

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

	return ResolveInitDataEnvironment(
		{
			autoStart: false,

			commit: Product.commit ?? process.env["ProductCommit"] ?? "dev",

			consoleForward: { includeStack: false, logNative: false },

			environment: {
				appHost: "desktop",

				appLanguage: ResolveLanguage(),

				appName: Product.nameLong ?? Product.nameShort ?? "Land",

				appRoot: URI(path.resolve(Out, "..")),

				appUriScheme: ResolveURIScheme(Product),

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

			quality:
				Product.quality ?? process.env["ProductQuality"] ?? "stable",

			remote: {
				authority: undefined,
				connectionData: null,
				isRemote: false,
			},

			telemetryInfo: {
				devDeviceId: "land-dev-device",

				firstSessionDate: new Date().toISOString(),

				machineId: "land-machine",

				msftInternal: false,

				sessionId: crypto.randomUUID(),

				sqmId: "land-sqm",
			},

			uiKind: 1,

			version:
				Product.version ?? process.env["ProductVersion"] ?? "1.118.0",

			workspace: null,
		},

		Product,

		Lifecycle,
	);
};
