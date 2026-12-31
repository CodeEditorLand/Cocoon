/**
 * # Cocoon/Source/Configuration/Variants/Type/VariantName.ts: every Cocoon variant name.
 *
 * @module Variants/Type/VariantName
 */

import type BuildModeName from "./BuildModeName.js";

import type ContentVariantName from "./ContentVariantName.js";

/** Every Cocoon variant name. */
type TypeVariantName = ContentVariantName | BuildModeName;

export type { TypeVariantName as default };
