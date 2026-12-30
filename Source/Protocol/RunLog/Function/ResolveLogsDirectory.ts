/**
 * # Cocoon/Source/Protocol/RunLog/Function/ResolveLogsDirectory: resolve the extension-host logs root.
 *
 * @module Protocol/RunLog/Function/ResolveLogsDirectory
 */

import os from "node:os";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

/** Returns the absolute logs directory named by InitData.logsLocation. */
export default (
	InitData: any,

	Environment: NodeJS.ProcessEnv = ReadEnvironment(),
): string => {
	const LogsLocation = InitData?.logsLocation;

	let Directory: string | undefined;

	if (typeof LogsLocation === "string" && LogsLocation.length > 0) {
		Directory = LogsLocation.startsWith("file:")
			? fileURLToPath(LogsLocation)
			: LogsLocation;
	} else if (LogsLocation && typeof LogsLocation === "object") {
		if (
			typeof LogsLocation.fsPath === "string" &&
			LogsLocation.fsPath.length > 0
		) {
			Directory = LogsLocation.fsPath;
		} else if (
			typeof LogsLocation.path === "string" &&
			LogsLocation.path.length > 0
		) {
			// URI component records carry `/C:/...` on Windows; strip the
			// drive-root slash so Node resolves the real absolute path.
			Directory = /^\/[A-Za-z]:[\\/]/.test(LogsLocation.path)
				? LogsLocation.path.slice(1)
				: LogsLocation.path;
		}
	}

	if (!Directory || Directory.trim().length === 0) {
		Directory =
			Environment["LAND_LOGS_DIR"] ||
			path.join(os.tmpdir(), "land-exthost-logs");
	}

	return path.resolve(Directory);
};
