/**
 * # Cocoon/Source/Protocol/RunLog/Interface/RunLogRecord: prepared run-scoped log segment Container row.
 *
 * @module Protocol/RunLog/Interface/RunLogRecord
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

import type { RunIdentityBody } from "./RunIdentity.js";

/** Typed body of one prepared run-scoped extension-host log segment Container row (wire schema land.exthost-run/1). */
export interface RunLogRecordBody extends RunIdentityBody {
	readonly Schema: "land.exthost-run/1";

	readonly BaseLogsDirectory: string;

	readonly Directory: string;

	readonly LogPath: string;

	readonly MetadataPath: string;

	readonly PointerPath: string;

	readonly Header: string;
}

export interface RunLogRecordKind extends Kind {
	readonly Body: RunLogRecordBody;

	readonly Name: "RunLogRecord";

	readonly Facets: NoFacets;
}

/** One prepared run-scoped extension-host log segment Container row and its metadata. */
type Type = Container<RunLogRecordKind>;

/** Build one prepared run-scoped log segment Container row. */
export const CreateRunLogRecordRow = (Body: RunLogRecordBody): Type =>
	CreateContainer<RunLogRecordKind>(`RunLogRecord:${Body.RunID}`, Body);

export type { Type as default, Type as RunLogRecord };
