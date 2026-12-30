/**
 * # Cocoon/Source/Protocol/InitData/Function/Product/ResolveProduct.ts: first readable `product.json` beside `Out`, else `{}`.
 *
 * @module Protocol/InitData/Function/Product/ResolveProduct
 */

import path from "node:path";

import ReadJSON from "./ReadJSON.js";

/** First readable `product.json` beside `Out`, else `{}`. */
export default (Out: string): any => {

	for (const Candidate of [
		path.join(Out, "product.json"),

		path.resolve(Out, "../product.json"),

		path.resolve(Out, "../../product.json"),
	]) {
		const Parsed = ReadJSON(Candidate);

		if (Parsed) return Parsed;
	}

	return {};
};
