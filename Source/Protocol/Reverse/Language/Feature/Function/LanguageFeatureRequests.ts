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

import {
	KeyOfRelayedDocument,
	WaitForRelayedDocument,
} from "../../../../Server/Function/ExtHost/DocumentRelayReadiness.js";

import RetryMissingDocument from "./RetryMissingDocument.js";

/**
 * Language-feature routes whose provider receives a URI but does not read the
 * document from `ExtHostDocuments` (file decorations apply to any resource,
 * open or not), so they must not wait for a document delta.
 */
const NonDocumentRoutes = new Set(["$provideFileDecoration"]);

/**
 * Expands `LanguageFeatureRoutes` into reverse request routes.
 *
 * A provider request for a just-opened document can overtake the renderer's
 * in-flight `$acceptDocumentsAndEditorsDelta` relay frame; the ext host then
 * rejects with `Unable to retrieve document from URI`. `RetryMissingDocument`
 * retries only that transient failure (bounded by its budget) so the real
 * provider result is returned once the document arrives.
 */

export default (): Record<string, ReverseRoute> => {

	const Out: Record<string, ReverseRoute> = {};

	for (const [Method, Spec] of Object.entries(LanguageFeatureRoutes)) {
		const Shape = Spec.Shape ?? "ExtHostLanguageFeatures";

		Out[Method] = {
			Kind: "Request",

			Proxy: Spec.Proxy,

			Run: async (Payload: any, State: ReverseState) => {
				const Args = LanguageArgumentsOf(Payload, Method);

				const Proxy = ProxyOf(State, Shape);

				const BuiltArgs = Spec.Build(Args, Method);

				// The renderer's document delta travels Wind -> Mountain ->
				// SendToExtHost -> ext-host socket, while this provider request
				// arrives through Mountain's separate language forward. Wait
				// (bounded) until the delta frame for this resource has been
				// written to the socket, so the ext host processes the document
				// before the provider request reads it. A document the renderer
				// already removed (preview tab replaced) or never synced cannot
				// be served by the ext host: skip the provider call instead of
				// invoking it against a missing document and logging failures.
				const ResourceKey = NonDocumentRoutes.has(Method)

					? undefined
					: KeyOfRelayedDocument(Args[1]);

				if (ResourceKey) {
					const Readiness = await WaitForRelayedDocument(ResourceKey);

					if (Readiness !== "Delivered") return undefined;
				}

				const Result = await RetryMissingDocument(() =>
					Proxy[Spec.Proxy](...BuiltArgs),
				);

				return Spec.Finish ? Spec.Finish(Result, Args) : Result;
			},

			Shape,
		};
	}

	return Out;
};
