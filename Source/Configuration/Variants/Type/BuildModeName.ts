/**
 * # Cocoon/Source/Configuration/Variants/Type/BuildModeName.ts: build mode name.
 *
 * @module Configuration/Variants/Type/BuildModeName
 *
 * ## Contract
 *
 * - `BuildModeName = "Bundle" | "Source"`: the closed build mode name set
 *   (how the code is emitted).
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
 */

/** Build mode name (how the code is emitted). */
type TypeBuildModeName = "Bundle" | "Source";

export type { TypeBuildModeName as default };
