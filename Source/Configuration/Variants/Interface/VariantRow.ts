/**
 * # Cocoon/Source/Configuration/Variants/Interface/VariantRow.ts: one Cocoon build configuration row.
 *
 * @module Variants/Interface/VariantRow
 */

import type VariantName from "../Type/VariantName.js";

/** One Cocoon build configuration row. */
export default interface VariantRow {

	readonly Name: VariantName;

	readonly Kind: "Content" | "Build";

	readonly Entry: string;

	readonly Config: string;

	readonly Output: string;

	readonly Notes: string;
}
