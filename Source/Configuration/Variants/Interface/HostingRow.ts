/**
 * # Cocoon/Source/Configuration/Variants/Interface/HostingRow.ts: one extension-host hosting variant row.
 *
 * @module Variants/Interface/HostingRow
 */

/**
 * One extension-host hosting variant row derived from the generated FeatureCore
 * profile rows (`ProfileKind`/`ProfileFeatures`): the hosting mode's runtime
 * adapter, upstream entry, accepted transports and shared host features. Both
 * the Reactor and non-Reactor plans (and every build flavor) read the derived
 * row through `HostingFor`/`HostingPlan`; there is no hand-maintained hosting
 * table.
 */
export default interface HostingRow {
	readonly Name: string;

	readonly ExtensionHost: readonly string[];

	readonly Supported: boolean;

	readonly Reason: string;

	/** Runtime mode the composition root executes for this row. */
	readonly Mode:
		"InProcess" | "Child" | "Worker" | "External" | "None" | "Unsupported";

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
