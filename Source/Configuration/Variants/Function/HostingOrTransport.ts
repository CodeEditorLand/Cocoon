/**
 * # Cocoon/Source/Configuration/Variants/Function/HostingOrTransport.ts: whether a name is a declared transport variant.
 *
 * @module Variants/Function/HostingOrTransport
 */

import TransportVariants from "../Value/TransportVariants.js";

/** Whether `Name` is a declared transport variant. */
export default (Name: string): boolean => {

	return Object.hasOwn(TransportVariants, Name);
};
