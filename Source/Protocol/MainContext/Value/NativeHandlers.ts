/**
 * # Cocoon/Source/Protocol/MainContext/Value/NativeHandlers.ts: the six bootstrap replies Cocoon owns.
 *
 * @module Protocol/MainContext/Value/NativeHandlers
 */

import type Handler from "../Type/Handler.js";

import ExtensionDescriptionOf from "../Function/ExtensionDescriptionOf.js";

import IsUnmapped from "../Function/IsUnmapped.js";

import NormalizeToolRecord from "../Function/NormalizeToolRecord.js";

import State from "./State.js";

/**
 * The six bootstrap replies Cocoon owns, keyed by exact `<Surface>/$method`.
 *
 * Every entry is a minimal reply the vanilla extension host needs to finish
 * activation; the generated table supplies the identity/classification of every
 * other method. `$getCommands` and `$getTools` forward through `ActiveRelay`
 * when one is registered; `$getExtension` answers from the `Drive` extension
 * snapshot.
 */
const NativeHandlers: Readonly<Record<string, Handler>> = {
	"ExtHostRPC/MainThreadCommandsShape/$getCommands": async () => {
		if (!State.ActiveRelay) return [];

		try {
			const Result = await State.ActiveRelay(
				"ExtHostRPC/MainThreadCommandsShape",

				"$getCommands",

				[],
			);

			return Array.isArray(Result) ? Result : [];
		} catch (Failure: unknown) {
			if (IsUnmapped(Failure)) return [];

			throw Failure;
		}
	},

	"ExtHostRPC/MainThreadConsoleShape/$logExtensionHostMessage": (
		Message: any,
	) => {
		try {
			console.log(
				"[exthost:console]",

				typeof Message === "object" && Message !== null
					? JSON.stringify(Message.arguments ?? Message)
					: Message,
			);
		} catch {}

		return undefined;
	},

	"ExtHostRPC/MainThreadExtensionServiceShape/$asBrowserUri": (Value: any) =>
		Promise.resolve(Value),

	"ExtHostRPC/MainThreadExtensionServiceShape/$getExtension": (
		ExtensionId: any,
	) => Promise.resolve(ExtensionDescriptionOf(ExtensionId) ?? null),

	"ExtHostRPC/MainThreadLanguageModelToolsShape/$getTools": async () => {
		if (!State.ActiveRelay) return [];

		try {
			const Result = await State.ActiveRelay(
				"ExtHostRPC/MainThreadLanguageModelToolsShape",

				"$getTools",

				[],
			);

			const List = Array.isArray(Result)
				? Result
				: Array.isArray(Result?.tools)
					? Result.tools
					: [];

			return List.map(NormalizeToolRecord);
		} catch (Failure: unknown) {
			if (IsUnmapped(Failure)) return [];

			throw Failure;
		}
	},

	"ExtHostRPC/MainThreadWindowShape/$getInitialState": async () => {
		if (State.ActiveRelay) {
			try {
				const Result = await State.ActiveRelay(
					"ExtHostRPC/MainThreadWindowShape",

					"$getInitialState",

					[],
				);

				if (Result && typeof Result === "object") {
					return {
						isActive: Result.isActive === true,

						isFocused: Result.isFocused === true,
					};
				}
			} catch (Failure: unknown) {
				if (!IsUnmapped(Failure)) throw Failure;
			}
		}

		return { isActive: true, isFocused: true };
	},
};

export default NativeHandlers;
