/**
 * # Cocoon/Source/Protocol/InitData/Function/Verify/VerifyCommit.ts: refuses a commit mismatch between init data and the Rest product tree.
 *
 * @module Protocol/InitData/Function/Verify/VerifyCommit
 */

import ResolveProduct from "../Product/ResolveProduct.js";

/** Refuses a commit mismatch between init data and the Rest product tree. */
export default (InitData: any, Out: string): void => {

	const Product = ResolveProduct(Out);

	const RendererCommit = String(InitData?.commit ?? "").trim();

	const ProductCommit = String(Product?.commit ?? "").trim();

	if (
		RendererCommit.length > 0 &&
		ProductCommit.length > 0 &&
		RendererCommit !== ProductCommit
	) {
		throw new Error(
			`Cocoon:InitData:VersionMismatch:${RendererCommit}:${ProductCommit}`,
		);
	}
};
