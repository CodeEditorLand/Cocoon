/**
 * # Cocoon/Source/Configuration/Variants/Interface/HostingRow.ts: one extension-host hosting variant row.
 *
 * @module Variants/Interface/HostingRow
 */

/**
 * One extension-host hosting variant row: the single unified core definition
 * of a hosting mode's runtime adapter, upstream entry, accepted transports and
 * shared host features. Both the Reactor and non-Reactor plans (and every
 * build flavor) read this one row through `HostingFor`/`HostingPlan`; there is
 * no second per-plan or per-flavor hosting table.
 */
export default interface HostingRow {
	readonly Name: string;

	readonly ExtensionHost: readonly string[];

	readonly Supported: boolean;

	readonly Reason: string;

	/** Runtime mode the composition root executes for this row. */
	readonly Mode:
		| "InProcess"
		| "Child"
		| "Worker"
		| "External"
		| "None"
		| "Unsupported";

	/** Upstream extension-host adapter this hosting loads. */
	readonly Entry:
		| "NodeExtensionHost"
		| "BrowserExtensionHost"
		| "NodeChild"
		| "External"
		| "None";

	/** Transport modes this hosting accepts (`MessagePort` for workers). */
	readonly Transports: readonly string[];

	/** Host features shared by every plan for this hosting. */
	readonly Features: readonly string[];
}
