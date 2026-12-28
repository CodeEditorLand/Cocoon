/**
 * # Cocoon/Source/Protocol/RunLog/Function/RewriteExthostLoggerResource: redirect only the extension-host log file.
 *
 * @module Protocol/RunLog/Function/RewriteExthostLoggerResource
 */

import path from "node:path";

import type RunLogRecord from "../Interface/RunLogRecord.js";

/** Outcome of redirecting one upstream logger resource. */
export interface RewriteOutcome {

	readonly Rewritten: boolean;

	readonly Resource: any;

	readonly LogPath?: string;
}

const ExtHostLogName = /^(?:remote|worker)?exthost\.log$/i;

const PathOf = (Resource: any): string | undefined => {

	if (!Resource || typeof Resource !== "object") return undefined;

	if (typeof Resource.fsPath === "string" && Resource.fsPath.length > 0) {
		return Resource.fsPath;
	}

	if (typeof Resource.path === "string" && Resource.path.length > 0) {
		return Resource.path;
	}

	return undefined;
};

/** Rewrites `exthost.log`/`remoteexthost.log`/`workerexthost.log` to the run directory. */
export default (Resource: any, Run: RunLogRecord): RewriteOutcome => {

	const SourcePath = PathOf(Resource);

	if (!SourcePath) return { Resource, Rewritten: false };

	const BaseName = path.basename(SourcePath);

	if (!ExtHostLogName.test(BaseName)) return { Resource, Rewritten: false };

	const Target = path.join(Run.Directory, BaseName.toLowerCase());

	if (path.resolve(SourcePath).toLowerCase() === Target.toLowerCase()) {
		return { Resource, Rewritten: false };
	}

	return {
		LogPath: Target,

		Resource: { ...Resource, path: Target, fsPath: Target },

		Rewritten: true,
	};
};
