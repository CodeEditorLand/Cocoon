/**
 * # Cocoon/Source/Protocol/RunLog/Function/BuildRunHeader: format the first line of a run log.
 *
 * @module Protocol/RunLog/Function/BuildRunHeader
 */

import type RunIdentity from "../Interface/RunIdentity.js";

/** Builds the structured `[land-run]` header line for one run's log. */
export default (Run: RunIdentity, LogPath: string): string =>
	`${Run.Body.LocalTimestamp} [info] [land-run] runID=${Run.Body.RunID} pid=${Run.Body.ProcessID} parentPID=${Run.Body.ParentProcessID} startedAt=${Run.Body.StartedAt} logPath=${LogPath}\n`;
