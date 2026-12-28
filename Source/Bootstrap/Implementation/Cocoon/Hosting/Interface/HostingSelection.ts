/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting/Interface/HostingSelection.ts: resolved hosting plan.
 *
 * @module Bootstrap/Cocoon/Hosting/Interface/HostingSelection
 */

import type HostingRow from "../../../../../Configuration/Variants/Interface/HostingRow.js";

import type HostingMode from "../Type/HostingMode.js";

/**
 * Resolved hosting plan for one run: the unified core row's `Mode`, `Entry`,
 * `Transports` and `Features` plus its name, support flag and reason.
 */
export default interface HostingSelection {

	readonly Name: string;

	readonly Mode: HostingMode;

	readonly Supported: boolean;

	readonly Reason: string;

	/** Upstream extension-host adapter this hosting loads. */
	readonly Entry: HostingRow["Entry"];

	/** Transport modes this hosting accepts. */
	readonly Transports: readonly string[];

	/** Host features shared by every plan for this hosting. */
	readonly Features: readonly string[];
}
