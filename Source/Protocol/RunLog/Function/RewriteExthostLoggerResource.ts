/**
 * # Cocoon/Source/Protocol/RunLog/Function/RewriteExthostLoggerResource: redirect only the extension-host log file.
 *
 * @module Protocol/RunLog/Function/RewriteExthostLoggerResource
 */

import path from "node:path";

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

import type RunLogRecord from "../Interface/RunLogRecord.js";

/** Typed body of one logger-resource rewrite outcome Container row. */
export interface RewriteOutcomeBody {
	readonly Rewritten: boolean;

	readonly Resource: any;

	readonly LogPath?: string;
}

export interface RewriteOutcomeKind extends Kind {
	readonly Body: RewriteOutcomeBody;

	readonly Name: "RewriteOutcome";

	readonly Facets: NoFacets;
}

/** Outcome of redirecting one upstream logger resource. */
export type RewriteOutcome = Container<RewriteOutcomeKind>;

const CreateRewriteOutcome = (Body: RewriteOutcomeBody): RewriteOutcome =>
	CreateContainer<RewriteOutcomeKind>(
		`RewriteOutcome:${Body.LogPath ?? "Unchanged"}`,

		Body,
	);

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

	if (!SourcePath) return CreateRewriteOutcome({ Resource, Rewritten: false });

	const BaseName = path.basename(SourcePath);

	if (!/^(?:remote|worker)?exthost\.log$/i.test(BaseName))
		return CreateRewriteOutcome({ Resource, Rewritten: false });

	const Target = path.join(Run.Body.Directory, BaseName.toLowerCase());

	if (path.resolve(SourcePath).toLowerCase() === Target.toLowerCase()) {
		return CreateRewriteOutcome({ Resource, Rewritten: false });
	}

	return CreateRewriteOutcome({
		LogPath: Target,

		Resource: { ...Resource, path: Target, fsPath: Target },

		Rewritten: true,
	});
};
