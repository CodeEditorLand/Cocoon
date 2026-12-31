/**
 * # Cocoon/Source/Protocol/RunLog/Function/InstallRunScopedExtensionHostLog: patch the upstream ext-host logger before import.
 *
 * @module Protocol/RunLog/Function/InstallRunScopedExtensionHostLog
 */

import type RunLogRecord from "../Interface/RunLogRecord.js";

import RewriteExthostLoggerResource from "./RewriteExthostLoggerResource.js";

/** Loads one module from the Rest output tree. */
export type LoadModule = (Out: string, Relative: string) => Promise<any>;

/**
 * Patches `ExtHostLoggerService.prototype.doCreateLogger` so only the
 * extension-host's own log is written into the run directory with rotation
 * disabled; extension and output-channel loggers keep their shared paths.
 */
export default async (
	Out: string,

	Run: RunLogRecord,

	Load: LoadModule,
): Promise<boolean> => {
	let Module: any;

	try {
		Module = await Load(
			Out,

			"vs/workbench/api/node/extHostLoggerService.js",
		);
	} catch {
		return false;
	}

	const Prototype = Module?.ExtHostLoggerService?.prototype;

	if (!Prototype || typeof Prototype.doCreateLogger !== "function") {
		return false;
	}

	if (Prototype.__landRunScopedLog) return false;

	const Original = Prototype.doCreateLogger;

	Prototype.doCreateLogger = function (
		this: any,

		Resource: any,

		LogLevel: any,

		Options?: any,
	): any {
		const Outcome = RewriteExthostLoggerResource(Resource, Run);

		if (!Outcome.Body.Rewritten) {
			return Original.call(this, Resource, LogLevel, Options);
		}

		return Original.call(this, Outcome.Body.Resource, LogLevel, {
			...(Options ?? {}),
			donotRotate: true,
		});
	};

	Prototype.__landRunScopedLog = true;

	return true;
};
