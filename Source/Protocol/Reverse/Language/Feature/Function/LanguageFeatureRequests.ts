/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/LanguageFeatureRequests.ts: LanguageFeatureRequests.
 *
 * @module Protocol/Reverse/Language/Feature/Function/LanguageFeatureRequests
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import LanguageArgumentsOf from "../../Function/LanguageArgumentsOf.js";

import LanguageFeatureRoutes from "../../Route/LanguageFeatureRoutes.js";

/** Expands `LanguageFeatureRoutes` into reverse request routes. */

export default (): Record<string, ReverseRoute> => {
	const Out: Record<string, ReverseRoute> = {};

	for (const [Method, Spec] of Object.entries(LanguageFeatureRoutes)) {
		const Shape = Spec.Shape ?? "ExtHostLanguageFeatures";

		Out[Method] = {
			Kind: "Request",

			Proxy: Spec.Proxy,

			Run: async (Payload: any, State: ReverseState) => {
				const Args = LanguageArgumentsOf(Payload, Method);

				const Target = ProxyOf(State, Shape);

				const Result = await Target[Spec.Proxy](
					...Spec.Build(Args, Method),
				);

				return Spec.Finish ? Spec.Finish(Result, Args) : Result;
			},

			Shape,
		};
	}

	return Out;
};
