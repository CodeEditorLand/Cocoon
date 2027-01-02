/**
 * # Cocoon/Source/Configuration/Variants/Type/ContentVariantName.ts: content variant name.
 *
 * @module Configuration/Variants/Type/ContentVariantName
 *
 * ## Contract
 *
 * - `ContentVariantName = "Main" | "Child" | "Bridge" | "Hooks"`: the closed
 *   content variant name set (what code the entry includes).
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
 */

/** Content variant name (what code the entry includes). */
type TypeContentVariantName = "Main" | "Child" | "Bridge" | "Hooks";

export type { TypeContentVariantName as default };
