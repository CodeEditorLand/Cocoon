/**
 * # Cocoon/Test/Reverse/Function/MapDropFileDataMethod.ts: test body proving RelayMethod maps tree drop-file data to $tree:resolveDropFileData.
 *
 * @module Test/Reverse/Function/MapDropFileDataMethod
 */

import { expect } from "vitest";

import RelayMethod from "../../../Source/Protocol/Relay/Function/Method/RelayMethod.js";

/** Assert RelayMethod maps $resolveDropFileData to the tree drop-file wire name. */
export default (): void => {
	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadTreeViewsShape",

			"$resolveDropFileData",
		),
	).toBe("$tree:resolveDropFileData");
};
