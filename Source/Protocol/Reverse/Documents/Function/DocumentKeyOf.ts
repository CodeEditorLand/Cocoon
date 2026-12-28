/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/DocumentKeyOf.ts: DocumentKeyOf.
 *
 * @module Protocol/Reverse/Documents/Function/DocumentKeyOf
 */

import NormalizeURIKey from "@codeeditorland/common/Target/Function/NormalizeURIKey.js";

/**
 * Stable map key for one URI component record: the shared canonical URI key,
 * with the legacy JSON-tuple fallback for records without a URI shape.
 */

export default (URI: any): string =>
	NormalizeURIKey(URI) ??
	JSON.stringify([
		URI?.scheme ?? "",

		URI?.authority ?? "",

		URI?.path ?? "",

		URI?.query ?? "",

		URI?.fragment ?? "",
	]);
