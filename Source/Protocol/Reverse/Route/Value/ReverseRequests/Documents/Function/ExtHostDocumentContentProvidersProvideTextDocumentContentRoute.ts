/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Documents/Function/ExtHostDocumentContentProvidersProvideTextDocumentContentRoute.ts: ExtHostDocumentContentProvidersProvideTextDocumentContentRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Documents/Function/ExtHostDocumentContentProvidersProvideTextDocumentContentRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ReverseRequests from "../../../ReverseRequests.js";

/** Builds the `ExtHostDocumentContentProviders$provideTextDocumentContent` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideTextDocumentContent",

		Run: (Payload: any, State: ReverseState) =>
			ReverseRequests["$provideTextDocumentContent"]!.Run(Payload, State),

		Shape: "ExtHostDocumentContentProviders",
	};
};
