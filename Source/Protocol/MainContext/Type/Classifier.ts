/**
 * # Cocoon/Source/Protocol/MainContext/Type/Classifier.ts: optional classifier override.
 *
 * @module Protocol/MainContext/Type/Classifier
 */

import type Classification from "../Interface/Classification.js";

/** Optional classifier override (defaults to generated `Classify`). */
type TypeClassifier = (Name: string, Method: string) => Classification;

export type { TypeClassifier as default };
