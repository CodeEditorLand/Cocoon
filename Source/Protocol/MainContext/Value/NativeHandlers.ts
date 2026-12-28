/**
 * # Cocoon/Source/Protocol/MainContext/Value/NativeHandlers.ts: the six bootstrap replies Cocoon owns.
 *
 * @module Protocol/MainContext/Value/NativeHandlers
 */

import fs from "node:fs";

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
 *
 * `$logExtensionHostMessage` writes the forwarded console line straight to the
 * OS stdout descriptor: the vanilla ext host patches `console.*` and
 * `process.stdout.write` to forward every line back through this handler, so
 * logging with either would re-enter the handler forever and nest the payload
 * each round.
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
			// Bypass the ext host's patched `console.*` and
			// `process.stdout.write`: both forward back into this handler, so
			// printing the forwarded line through them recurses without bound.
			fs.writeSync(
				1,

				`[exthost:console] ${
					(typeof Message === "object" && Message !== null
						? JSON.stringify(Message.arguments ?? Message)
						: Message) ?? ""
				}\n`,
			);
		} catch {
			/* swallow-policy: justified best-effort extension host console write */
		}

		return undefined;
	},

	"ExtHostRPC/MainThreadExtensionServiceShape/$asBrowserUri": (Value: any) =>
		Promise.resolve(Value),

	"ExtHostRPC/MainThreadExtensionServiceShape/$getExtension": (
		ExtensionID: any,
	) => Promise.resolve(ExtensionDescriptionOf(ExtensionID) ?? null),

	"ExtHostRPC/MainThreadLanguageModelToolsShape/$getTools": async () => {
		if (!State.ActiveRelay) return [];

		try {
			const Result = await State.ActiveRelay(
				"ExtHostRPC/MainThreadLanguageModelToolsShape",

				"$getTools",

				[],
			);

			return (
				Array.isArray(Result)
					? Result
					: Array.isArray(Result?.tools)
						? Result.tools
						: []
			).map(NormalizeToolRecord);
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
