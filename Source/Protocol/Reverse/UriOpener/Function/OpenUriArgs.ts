/**
 * # Cocoon/Source/Protocol/Reverse/UriOpener/Function/OpenUriArgs.ts: OpenUriArgs.
 *
 * @module Protocol/Reverse/UriOpener/Function/OpenUriArgs
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { NormalizeUri } from "../../../InitData.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import UriOpenerIdOf from "./UriOpenerIdOf.js";

/** Builds the `$openUri` argument list (`{ resolvedUri, sourceUri, viewColumn }`). */

export default (Payload: any): unknown[] => {
	const Id = UriOpenerIdOf(Payload, "ExtHostUriOpeners$openUri");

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
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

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
		Id,

		{
			resolvedUri: NormalizeUri(ResolvedRaw),

			sourceUri: NormalizeUri(SourceRaw),

			viewColumn: ViewColumn,
		},

		CancellationTokenStub,
	];
};
