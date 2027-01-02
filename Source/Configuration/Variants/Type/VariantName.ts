/**
 * # Cocoon/Source/Configuration/Variants/Type/VariantName.ts: every Cocoon variant name.
 *
 * @module Configuration/Variants/Type/VariantName
 *
 * ## Contract
 *
 * - `VariantName = ContentVariantName | BuildModeName`: every Cocoon variant
 *   name.
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
 */

import type BuildModeName from "./BuildModeName.js";
import type ContentVariantName from "./ContentVariantName.js";

/** Every Cocoon variant name. */
type TypeVariantName = ContentVariantName | BuildModeName;

export type { TypeVariantName as default };
