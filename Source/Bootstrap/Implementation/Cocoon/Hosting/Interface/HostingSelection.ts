/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting/Interface/HostingSelection.ts: resolved hosting plan.
 *
 * @module Bootstrap/Cocoon/Hosting/Interface/HostingSelection
 */

import type HostingMode from "../Type/HostingMode.js";

/** Resolved hosting plan for one run. */
export default interface HostingSelection {

	readonly Name: string;

	readonly Mode: HostingMode;

	readonly Supported: boolean;

	readonly Reason: string;
}
