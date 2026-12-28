/**
 * # Cocoon/Source/Protocol/RunLog/Interface/RunLogRecord: prepared run-scoped log segment.
 *
 * @module Protocol/RunLog/Interface/RunLogRecord
 */

import type RunIdentity from "./RunIdentity.js";

/** One prepared run-scoped extension-host log segment and its metadata. */
export default interface RunLogRecord extends RunIdentity {

	readonly Schema: "land.exthost-run/1";

	readonly BaseLogsDirectory: string;

	readonly Directory: string;

	readonly LogPath: string;

	readonly MetadataPath: string;

	readonly PointerPath: string;

	readonly Header: string;
}
