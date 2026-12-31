/**
 * # Cocoon/Source/Protocol/RunLog/Function/CreateRunIdentity: derive one run's ID and timestamps.
 *
 * @module Protocol/RunLog/Function/CreateRunIdentity
 */

import { SystemClock } from "@codeeditorland/common/Target/Function/Clock.js";

import { CreateRunIdentityRow } from "../Interface/RunIdentity.js";

import type RunIdentity from "../Interface/RunIdentity.js";

/** Options accepted by CreateRunIdentity; tests pin every time/process input. */
export interface CreateRunIdentityOptions {
	readonly Now?: Date;

	readonly ProcessID?: number;

	readonly ParentProcessID?: number;
}

const Pad = (Value: number, Width = 2): string =>
	String(Value).padStart(Width, "0");

/** Formats a local timestamp matching the spdlog line prefix. */
export const FormatLocalTimestamp = (Value: Date): string =>
	`${Value.getFullYear()}-${Pad(Value.getMonth() + 1)}-${Pad(
		Value.getDate(),
	)} ${Pad(Value.getHours())}:${Pad(Value.getMinutes())}:${Pad(
		Value.getSeconds(),
	)}.${Pad(Value.getMilliseconds(), 3)}`;

/** Formats the sortable UTC run stamp used in the run directory name. */
export const FormatUTCStamp = (Value: Date): string =>
	`${Value.getUTCFullYear()}${Pad(Value.getUTCMonth() + 1)}${Pad(
		Value.getUTCDate(),
	)}T${Pad(Value.getUTCHours())}${Pad(Value.getUTCMinutes())}${Pad(
		Value.getUTCSeconds(),
	)}${Pad(Value.getUTCMilliseconds(), 3)}Z`;

/** Creates one run identity from a clock and process IDs. */
export default (Options: CreateRunIdentityOptions = {}): RunIdentity => {
	const Now = Options.Now ?? new Date(SystemClock.WallMillis());

	const ProcessID = Options.ProcessID ?? process.pid;

	const ParentProcessID = Options.ParentProcessID ?? process.ppid;

	return CreateRunIdentityRow({
		LocalTimestamp: FormatLocalTimestamp(Now),

		ParentProcessID,

		ProcessID,

		RunID: `${FormatUTCStamp(Now)}-${ProcessID}`,

		StartedAt: Now.toISOString(),
	});
};
