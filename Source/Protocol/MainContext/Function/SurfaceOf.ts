/**
 * # Cocoon/Source/Protocol/MainContext/Function/SurfaceOf.ts: exact Water surface ID.
 *
 * @module Protocol/MainContext/Function/SurfaceOf
 */

import ShapeOf from "./ShapeOf.js";

/** Exact Water surface ID for one `MainContext` identifier or shape. */
export default (Name: string): string => `ExtHostRPC/${ShapeOf(Name)}`;
