/**
 * # Cocoon/Source/Protocol/RunLog/Interface/RunIdentity: one extension-host process identity.
 *
 * @module Protocol/RunLog/Interface/RunIdentity
 */

/** Identity of one extension-host run, derived from its start time and PID. */
export default interface RunIdentity {

	readonly RunID: string;

	readonly StartedAt: string;

	readonly LocalTimestamp: string;

	readonly ProcessID: number;

	readonly ParentProcessID: number;
}
