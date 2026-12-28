/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/RelayParameters.ts: normalizes one `MainThread*Shape` positional argument list into the object payload Mountain expects.
 *
 * @module Protocol/Relay/Function/Method/RelayParameters
 */

import EncodeChatBuffers from "./EncodeChatBuffers.js";

import ViewColumnFromPosition from "./ViewColumnFromPosition.js";

import {
	MainThreadPayloadByMethod,
	type MainThreadPayloadMapping,
} from "../../../Generated/MainThreadProtocol.js";

/**
 * Normalizes one `MainThread*Shape` positional argument list into the object
 * payload Mountain's `GenericRequest` atoms expect. Methods without a verified
 * object mapping keep the positional array.
 */
export default (Method: string, Arguments: any[]): any => {

	const Args = Array.isArray(Arguments) ? Arguments : [];

	const Mapping: MainThreadPayloadMapping = MainThreadPayloadByMethod[
		Method
	] ?? { Kind: "Positional" };

	switch (Mapping.Kind) {
		case "Positional":
			return Args;

		// Chat streaming binary data parts (`LanguageModelDataPart`) carry
		// `VSBuffer` values inside the ext-host `SerializableObjectWithBuffers`.
		// `JSON.stringify` would flatten a `Uint8Array` into a numeric-key
		// object; encode every buffer as `{ buffer: "<base64>" }` so Mountain
		// can store/forward the part and Cocoon's `Reverse` routes revive it
		// into a real `VSBuffer` for the requesting extension.
		case "ChatBuffers": {
			const Encoded = [...Args];

			if (Encoded.length > Mapping.ArgumentIndex) {
				Encoded[Mapping.ArgumentIndex] = EncodeChatBuffers(
					Encoded[Mapping.ArgumentIndex],
				);
			}

			return Encoded;
		}

		case "ShowTextDocument": {
			const Options =
				Args[1] && typeof Args[1] === "object" ? Args[1] : {};

			const Position =
				typeof Options.position === "number"
					? Options.position
					: undefined;

			const ViewColumn =
				Position !== undefined
					? ViewColumnFromPosition(Position)

					: typeof Options.viewColumn === "number"
						? Options.viewColumn
						: undefined;

			const Payload: Record<string, unknown> = {
				options: Args[1],

				preserveFocus:
					typeof Options.preserveFocus === "boolean"
						? Options.preserveFocus
						: Args[2] === true,

				uri: Args[0],

				viewColumn: ViewColumn,
			};

			if (Position !== undefined) Payload.position = Position;

			if (Options.selection !== undefined) {
				Payload.selection = Options.selection;
			}

			if (Options.pinned !== undefined) Payload.pinned = Options.pinned;

			return Payload;
		}

		case "Object": {
			const Payload: Record<string, unknown> = {};

			for (const [Key, Index] of Object.entries(Mapping.Fields)) {
				Payload[Key] = Args[Index];
			}

			return Payload;
		}
	}
};
