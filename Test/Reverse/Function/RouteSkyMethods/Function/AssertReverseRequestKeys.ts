/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertReverseRequestKeys.ts: asserts ReverseRegistry.Requests holds every expected Sky request route key.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertReverseRequestKeys
 */

import { expect } from "vitest";

import ReverseRegistry from "../../../../../Source/Protocol/Reverse/Core/Registry/Value/ReverseRegistry.js";

import ReverseRequestKeys from "../Value/ReverseRequestKeys.js";

/** Assert ReverseRegistry.Requests holds every expected Sky request route key. */
export default (): void => {
	expect(Object.keys(ReverseRegistry.Requests).sort()).toEqual(
		ReverseRequestKeys,
	);
};
