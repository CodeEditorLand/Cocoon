/**
 * # Cocoon/Source/Protocol/Reverse/URIOpener/Function/OpenURIArgs.ts: OpenURIArgs.
 *
 * @module Protocol/Reverse/URIOpener/Function/OpenURIArgs
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import { NormalizeURI } from "../../../InitData.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import URIOpenerIDOf from "./URIOpenerIDOf.js";

/** Builds the `$openUri` argument list (`{ resolvedUri, sourceUri, viewColumn }`). */

export default (Payload: any): unknown[] => {

	const ID = URIOpenerIDOf(Payload, "ExtHostUriOpeners$openUri");

	const Context =
		Payload &&
		typeof Payload === "object" &&
		!Array.isArray(Payload) &&
		Payload.context &&
		typeof Payload.context === "object"
			? Payload.context
			: Payload;

	const ResolvedRaw = Array.isArray(Payload)

		? Payload[1]
		: (Context?.resolvedUri ??
			Context?.uri ??
			Context?.url ??
			Payload?.uri ??
			Payload?.resolvedUri);

	if (
		ResolvedRaw === undefined ||
		ResolvedRaw === null ||
		ResolvedRaw === ""
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			"Cocoon:Reverse:MissingUri:ExtHostUriOpeners$openUri",
		);
	}

	const SourceRaw = Array.isArray(Payload)

		? (Payload[2] ?? ResolvedRaw)

		: (Context?.sourceUri ?? Payload?.sourceUri ?? ResolvedRaw);

	const ViewColumn =
		typeof Context?.viewColumn === "number"
			? Context.viewColumn
			: typeof Payload?.viewColumn === "number"
				? Payload.viewColumn
				: -1;

	return [
		ID,

		{
			resolvedUri: NormalizeURI(ResolvedRaw),

			sourceUri: NormalizeURI(SourceRaw),

			viewColumn: ViewColumn,
		},

		CancellationTokenStub,
	];
};
