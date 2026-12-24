/**
 * # Cocoon/Source/Protocol/Reverse/Language/Route/SecretChangedRoute.ts: SecretChangedRoute.
 *
 * @module Protocol/Reverse/Language/Route/SecretChangedRoute
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the shared `$onDidChangePassword` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidChangePassword",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = Array.isArray(Payload)
				? { extensionId: Payload[0], key: Payload[1] }
				: (Payload ?? {});

			const ExtensionId =
				Record.extensionId ?? Record.extension_id ?? Record.id;

			const Key = Record.key;

			if (
				typeof ExtensionId !== "string" ||
				ExtensionId.length === 0 ||
				typeof Key !== "string"
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingSecretIdentity:$onDidChangePassword",
				);
			}

			const Secrets = ProxyOf(State, "ExtHostSecretState");

			await Secrets.$onDidChangePassword({
				extensionId: ExtensionId,

				key: Key,
			});

			return undefined;
		},

		Shape: "ExtHostSecretState",
	};
};
