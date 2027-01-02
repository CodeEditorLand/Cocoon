/**
 * # Cocoon/Source/Configuration/Variants/Function/HostingOrTransport.ts: whether a name is a declared transport variant.
 *
 * @module Configuration/Variants/Function/HostingOrTransport
 *
 * ## Contract
 *
 * - `Fn(Name: string) -> boolean`: `true` when `Name` is an own property of
 *   `TransportVariants`.
 *
 * ## Limits
 *
 * - Checks transport variant names only, not hosting variant names, despite
 *   the file name.
 */

import TransportVariants from "../Value/TransportVariants.js";

/** Whether `Name` is a declared transport variant. */
export default (Name: string): boolean => {
	return Object.hasOwn(TransportVariants, Name);
};
