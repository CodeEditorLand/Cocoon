/**
 * # Cocoon/Source/Protocol/Reverse/Search/Function/StartSearchArgs.ts: StartSearchArgs.
 *
 * @module Protocol/Reverse/Search/Function/StartSearchArgs
 */

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import ProviderArgumentOf from "../../Provider/Function/ProviderArgumentOf.js";

import ProviderHandleOf from "../../Provider/Function/ProviderHandleOf.js";

/** Builds the `$startSearch` argument list. */

export default (Payload: any): unknown[] => {
	const Handle = ProviderHandleOf(
		ProviderArgumentOf(Payload, 0, "handle"),

		"ExtHostAiSettingsSearch$startSearch",
	);

	const QueryRaw = ProviderArgumentOf(Payload, 1, "query");

	const Option = ProviderArgumentOf(Payload, 2, "option") ??
		ProviderArgumentOf(Payload, 2, "options") ?? {
			embeddingsOnly: false,

			limit: 5,
		};

	return [
		Handle,

		typeof QueryRaw === "string" ? QueryRaw : "",

		Option,

		CancellationTokenStub,
	];
};
