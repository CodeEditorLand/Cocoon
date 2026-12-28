/**
 * # Cocoon/Source/Protocol/RunLog/Function/BuildRunHeader: format the first line of a run log.
 *
 * @module Protocol/RunLog/Function/BuildRunHeader
 */

import type RunIdentity from "../Interface/RunIdentity.js";

/** Builds the structured `[land-run]` header line for one run's log. */
export default (Run: RunIdentity, LogPath: string): string =>
	`${Run.LocalTimestamp} [info] [land-run] runID=${Run.RunID} pid=${Run.ProcessID} parentPID=${Run.ParentProcessID} startedAt=${Run.StartedAt} logPath=${LogPath}\n`;
