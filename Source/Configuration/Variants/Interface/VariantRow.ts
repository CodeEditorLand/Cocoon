/**
 * # Cocoon/Source/Configuration/Variants/Interface/VariantRow.ts: one Cocoon build configuration row.
 *
 * @module Configuration/Variants/Interface/VariantRow
 *
 * ## Contract
 *
 * - `VariantRow`: one Cocoon build configuration row with `Name`, `Kind`
 *   (`"Content"` or `"Build"`), `Entry`, `Config`, `Output` and `Notes`.
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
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
