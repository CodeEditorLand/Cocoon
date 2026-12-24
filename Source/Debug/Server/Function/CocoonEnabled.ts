/**
 * # Cocoon/Source/Debug/Server/Function/CocoonEnabled.ts: whether a layer mode enables the Cocoon server.
 *
 * @module Cocoon/Debug/Server/Function/CocoonEnabled
 */

import type LayerMode from "../Type/LayerMode.js";

/** Whether the parsed mode enables the Cocoon inspection layer. */
export default (M: LayerMode): boolean => M === "cocoon" || M === "both";
