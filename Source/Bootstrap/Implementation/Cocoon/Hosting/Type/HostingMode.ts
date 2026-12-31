/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Hosting/Type/HostingMode.ts: runtime hosting mode.
 *
 * @module Bootstrap/Cocoon/Hosting/Type/HostingMode
 */

/** Runtime hosting mode. */
type TypeHostingMode =
	"InProcess" | "Child" | "Worker" | "External" | "None" | "Unsupported";

export type { TypeHostingMode as default };
