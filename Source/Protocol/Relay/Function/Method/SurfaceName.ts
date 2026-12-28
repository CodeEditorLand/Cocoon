/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/SurfaceName.ts: strips the `ExtHostRPC/` surface prefix when present.
 *
 * @module Protocol/Relay/Function/Method/SurfaceName
 */

/** Strip the `ExtHostRPC/` surface prefix when present. */
export default (Surface: string): string => {

	return Surface.startsWith("ExtHostRPC/")

		? Surface.slice("ExtHostRPC/".length)

		: Surface;
};
