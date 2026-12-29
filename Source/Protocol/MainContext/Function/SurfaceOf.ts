/**
 * # Cocoon/Source/Protocol/MainContext/Function/SurfaceOf.ts: exact `ExtHostRPC/<Shape>` surface ID.
 *
 * @module Protocol/MainContext/Function/SurfaceOf
 */

import ShapeOf from "./ShapeOf.js";

/** Exact `ExtHostRPC/<Shape>` surface ID for one `MainContext` identifier or shape. */
export default (Name: string): string => `ExtHostRPC/${ShapeOf(Name)}`;
