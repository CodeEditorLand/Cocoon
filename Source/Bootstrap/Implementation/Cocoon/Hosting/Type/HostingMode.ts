/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting/Type/HostingMode.ts: runtime hosting mode.
 *
 * @module Bootstrap/Cocoon/Hosting/Type/HostingMode
 */

/** Runtime hosting mode. */
type Type =
	| "InProcess"
	| "Child"
	| "Worker"
	| "External"
	| "None"
	| "Unsupported";

export type { Type as default };
