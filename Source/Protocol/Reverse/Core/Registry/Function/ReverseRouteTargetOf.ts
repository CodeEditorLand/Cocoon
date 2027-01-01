/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Function/ReverseRouteTargetOf.ts: ReverseRouteTargetOf.
 *
 * @module Protocol/Reverse/Core/Registry/Function/ReverseRouteTargetOf
 *
 * ## Contract
 *
 * - Resolves one hand route's normalized target: `Kind` from the route and
 *   `Shape`/`Proxy` from the literal string or, for a dynamic selector, from
 *   the generated `DynamicShapeTargets`/`DynamicProxyTargets` policy union.
 *
 * ## Limits
 *
 * - Target normalization only; descriptor matching lives in
 *   `CreateReverseHandlerRows` and `CreateReverseRegistry`.
 */

import {
	DynamicProxyTargets,
	DynamicShapeTargets,
} from "../../../../Generated/ReversePolicy.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

/** Resolves one reverse route's normalized Kind, Shape and Proxy target. */

export default (
	Key: string,

	Route: ReverseRoute,
): {
	readonly Kind: "Notification" | "Request";

	readonly Shape: string;

	readonly Proxy: string;
} => ({
	Kind: Route.Kind,

	Shape:
		typeof Route.Shape === "function"
			? (DynamicShapeTargets[Key] ?? []).join("|")
			: Route.Shape,

	Proxy:
		typeof Route.Proxy === "function"
			? (DynamicProxyTargets[Key] ?? []).join("|")
			: Route.Proxy,
});
