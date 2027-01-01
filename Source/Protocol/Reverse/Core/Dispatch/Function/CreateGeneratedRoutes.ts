/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/CreateGeneratedRoutes.ts: CreateGeneratedRoutes.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/CreateGeneratedRoutes
 */

import { ReverseAdapters } from "../../../../Generated/ReverseAdapters.js";
import { gRPCError, gRPCStatus } from "../../../../Server.js";
import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";
import SCMHandleOf from "../../../Identity/Function/SCMHandleOf.js";
import SCMHistoryItemIDOf from "../../../SCM/History/Function/SCMHistoryItemIDOf.js";
import SCMHistoryParentIDOf from "../../../SCM/History/Function/SCMHistoryParentIDOf.js";
import SCMHistoryRefsOf from "../../../SCM/History/Function/SCMHistoryRefsOf.js";
import CancellationTokenStub from "../../Value/CancellationTokenStub.js";
import CallRoute from "./CallRoute.js";

/**
 * Builds the transparent reverse routes from every generated typed adapter row
 * of one kind. `Arguments` binds positional payload arrays by index and named
 * payload objects by parameter name, `Single` accepts one non-primitive
 * parameter as the whole payload DTO, and `Codec` decodes through the named DTO
 * codec (token stub, SCM handle/history codecs, required path). `Dynamic`
 * selector unions and `Unresolved` missing-signature rows stay hand-handled.
 */

/** Decodes one named DTO codec parameter from the payload. */

type DecodeCodec = (Payload: any, Method: string, Name: string) => any;

const Codecs: Readonly<Record<string, DecodeCodec>> = {
	RequiredPath: (Payload: any, Method: string) => {
		const Path = typeof Payload?.path === "string" ? Payload.path : "";

		if (Path.length === 0) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:MissingPath:${Method}`,
			);
		}

		return Path;
	},

	SCMHandle: (Payload: any, Method: string) => SCMHandleOf(Payload, Method),

	SCMHistoryItemID: (Payload: any, Method: string) =>
		SCMHistoryItemIDOf(Payload, Method, "historyItemID"),

	SCMHistoryParentID: (Payload: any) => SCMHistoryParentIDOf(Payload),

	SCMHistoryRefs: (Payload: any) => SCMHistoryRefsOf(Payload),

	Token: () => CancellationTokenStub,
};

/** Reads one positional or named payload argument. */

const ExtractArgument = (Payload: any, Index: number, Name: string): any => {
	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Name in Payload) {
		return Payload[Name];
	}

	return undefined;
};

/** Reads the single DTO payload, preferring the named field and falling back to the whole payload. */

const ExtractSingle = (Payload: any, Name: string): any => {
	if (Array.isArray(Payload)) return Payload[0];

	if (Payload && typeof Payload === "object") {
		return (Name in Payload ? Payload[Name] : undefined) ?? Payload;
	}

	return Payload;
};

/** The canonical wire method a codec reports in its validation errors. */

const MethodOf = (Key: string, Shape: string, Proxy: string): string => {
	if (Shape === "ExtHostSCM" && !Key.startsWith("scm.")) {
		return `scm.${Proxy.startsWith("$") ? Proxy.slice(1) : Proxy}`;
	}

	return Key;
};

export default (
	Kind: "Notification" | "Request",
): Record<string, ReverseRoute> => {
	const Routes: Record<string, ReverseRoute> = {};

	for (const Row of ReverseAdapters) {
		if (Row.Kind !== Kind) continue;

		if (Row.Mode === "Dynamic" || Row.Mode === "Unresolved") continue;

		const Parameters = Row.Parameters;

		Routes[Row.Key] = CallRoute(
			Row.Kind,

			Row.Shape,

			Row.Proxy,

			(Payload: any) => {
				const Method = MethodOf(Row.Key, Row.Shape, Row.Proxy);

				return Parameters.map((Name, Index) => {
					const Codec = Row.Codecs[Index] ?? "Value";

					if (Codec !== "Value") {
						const Decode = Codecs[Codec];

						if (!Decode) {
							throw new Error(
								`Cocoon:Reverse:UnknownCodec:${Codec}:${Row.Key}`,
							);
						}

						return Decode(Payload, Method, Name);
					}

					return Row.Mode === "Single"
						? ExtractSingle(Payload, Name)
						: ExtractArgument(Payload, Index, Name);
				});
			},
		);
	}

	return Routes;
};
