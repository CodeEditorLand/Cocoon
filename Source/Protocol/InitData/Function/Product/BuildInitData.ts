/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/BuildInitData.ts: builds the ExtHostInitData payload for the hosted extension host.
 *
 * @module Protocol/InitData/Function/Product/BuildInitData
 *
 * ## Contract
 *
 * - With `LAND_INIT_DATA_FILE` present, returns the normalized Mountain payload; Mountain derives its `logsLocation`, `environment.globalStorageHome` and `environment.workspaceStorageHome` from the typed `LandEnvironmentDescriptor` (and carries it as `landEnvironment`).
 * - Otherwise synthesizes the payload and derives `StorageRoot` (`<userDataDir>/User`, so `globalStorage`/`workspaceStorage` land under the host profile root) and `LogsRoot` (`logsPath`) from the host descriptor Mountain serializes into `LAND_ENVIRONMENT_DESCRIPTOR` when present; explicit `LAND_STORAGE_HOME`/`LAND_LOGS_DIR` overrides win, and with no descriptor the previous `os.tmpdir()` defaults are kept.
 */

import fs from "node:fs";

import os from "node:os";

import path from "node:path";

import {
	EnvironmentDescriptorSchema,
	ProjectEnvironmentDescriptor,
	type LandEnvironmentDescriptor,
} from "@codeeditorland/common/Generated/EnvironmentDescriptor.js";

import {
	ReadLandEnvironmentDescriptor,
	ReadLandInitDataFile,
	ReadLandLogsDirectory,
	ReadLandStorageHome,
	ReadProductCommit,
	ReadProductQuality,
	ReadProductVersion,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import { DecodeBoundaryJSON } from "@codeeditorland/common/Target/Function/Boundary.js";

import {
	FormatUTCMillis,
	SystemClock,
} from "@codeeditorland/common/Target/Function/Clock.js";

import { MintSessionID } from "@codeeditorland/common/Target/Function/Identity.js";

import type InitDataLifecycle from "../../Interface/InitDataLifecycle.js";

import ResolveLanguage from "../Language/ResolveLanguage.js";

import CreateInitDataLifecycle from "../Lifecycle/CreateInitDataLifecycle.js";

import ResolveInitDataEnvironment from "../Lifecycle/ResolveInitDataEnvironment.js";

import ResolveURIScheme from "../URI/ResolveURIScheme.js";

import URI from "../URI/URI.js";

import ReadInitDataFile from "./ReadInitDataFile.js";

import ResolveProduct from "./ResolveProduct.js";

import ScanExtensions from "./ScanExtensions.js";

/** Reads the typed host descriptor Mountain serializes into `LAND_ENVIRONMENT_DESCRIPTOR`, if any. */
const ReadHostEnvironmentDescriptor = ():
	LandEnvironmentDescriptor | undefined => {

	const Raw = ReadLandEnvironmentDescriptor();

	if (!Raw) return undefined;

	try {
		const Decoded = DecodeBoundaryJSON(Raw);

		if (!Decoded.Accept) return undefined;

		const Projected = ProjectEnvironmentDescriptor(Decoded.Value);

		if (
			Projected.schema !== EnvironmentDescriptorSchema ||
			typeof Projected.userDataDir !== "string" ||
			typeof Projected.logsPath !== "string" ||
			typeof Projected.homeDir !== "string" ||
			typeof Projected.tmpDir !== "string" ||
			typeof Projected.builtinExtensionsPath !== "string" ||
			typeof Projected.extensionsPath !== "string" ||
			!(typeof Projected.devLog === "string" || Projected.devLog === null)
		) {
			return undefined;
		}

		return Projected as LandEnvironmentDescriptor;
	} catch {
		/* swallow-policy: justified expected missing or malformed environment descriptor fallback */
		return undefined;
	}
};

/** Builds the `ExtHostInitData` payload for the hosted extension host. */
export default (
	Out: string,

	Lifecycle: InitDataLifecycle = CreateInitDataLifecycle(),
): any => {

	const File = ReadLandInitDataFile();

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

	const HostDescriptor = ReadHostEnvironmentDescriptor();

	const StorageRoot =
		ReadLandStorageHome() ??
		(HostDescriptor
			? path.join(HostDescriptor.userDataDir, "User")
			: path.join(os.tmpdir(), "land-exthost-storage"));

	const LogsRoot =
		ReadLandLogsDirectory() ??
		(HostDescriptor
			? HostDescriptor.logsPath
			: path.join(os.tmpdir(), "land-exthost-logs"));

	fs.mkdirSync(path.join(StorageRoot, "globalStorage"), { recursive: true });

	fs.mkdirSync(path.join(StorageRoot, "workspaceStorage"), {
		recursive: true,
	});

	fs.mkdirSync(LogsRoot, { recursive: true });

	return ResolveInitDataEnvironment(
		{
			autoStart: false,

			commit: Product.commit ?? ReadProductCommit() ?? "dev",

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

			quality: Product.quality ?? ReadProductQuality() ?? "stable",

			remote: {
				authority: undefined,
				connectionData: null,
				isRemote: false,
			},

			telemetryInfo: {
				devDeviceId: "land-dev-device",

				firstSessionDate: FormatUTCMillis(SystemClock.WallMillis()),

				machineId: "land-machine",

				msftInternal: false,

				sessionId: MintSessionID(),

				sqmId: "land-sqm",
			},

			uiKind: 1,

			version: Product.version ?? ReadProductVersion() ?? "1.118.0",

			workspace: null,
		},

		Product,

		Lifecycle,
	);
};
