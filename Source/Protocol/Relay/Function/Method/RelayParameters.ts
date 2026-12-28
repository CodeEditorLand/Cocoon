/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/RelayParameters.ts: normalizes one `MainThread*Shape` positional argument list into the object payload Mountain expects.
 *
 * @module Protocol/Relay/Function/Method/RelayParameters
 */

import EncodeChatBuffers from "./EncodeChatBuffers.js";

import ViewColumnFromPosition from "./ViewColumnFromPosition.js";

/**
 * Normalizes one `MainThread*Shape` positional argument list into the object
 * payload Mountain's `GenericRequest` atoms expect. Methods without a verified
 * object mapping keep the positional array.
 */
export default (Method: string, Arguments: any[]): any => {
	const Args = Array.isArray(Arguments) ? Arguments : [];

	switch (Method) {
		// Chat streaming binary data parts (`LanguageModelDataPart`) carry
		// `VSBuffer` values inside the ext-host `SerializableObjectWithBuffers`.
		// `JSON.stringify` would flatten a `Uint8Array` into a numeric-key
		// object; encode every buffer as `{ buffer: "<base64>" }` so Mountain
		// can store/forward the part and Cocoon's `Reverse` routes revive it
		// into a real `VSBuffer` for the requesting extension.
		case "$tryStartChatRequest": {
			const Encoded = [...Args];

			if (Encoded.length > 3) {
				Encoded[3] = EncodeChatBuffers(Encoded[3]);
			}

			return Encoded;
		}

		case "$reportResponsePart": {
			const Encoded = [...Args];

			if (Encoded.length > 1) {
				Encoded[1] = EncodeChatBuffers(Encoded[1]);
			}

			return Encoded;
		}

		case "$readFile":
		case "$stat":
		case "$readdir":
		case "$mkdir":
		case "$delete":
			return { options: Args[1], path: Args[0], uri: Args[0] };

		case "$writeFile":
			return {
				content: Args[1],

				options: Args[2],

				path: Args[0],

				uri: Args[0],
			};

		case "$rename":
		case "$copy":
			return { from: Args[0], options: Args[2], to: Args[1] };

		case "$registerCommand":
			return { id: Args[0] };

		case "$unregisterCommand":
			return { commandId: Args[0], id: Args[0] };

		// Terminal profile providers are registered by extensions (for
		// example js-debug's JavaScript Debug Terminal) through
		// MainThreadTerminalService.$registerProfileProvider(id,
		// extensionIdentifier). Mountain's Terminal.CreateEffect consumer
		// reads named providerId/extensionId fields (or positional 0/1).
		case "$registerProfileProvider":
			return { extensionId: Args[1], providerId: Args[0] };

		case "$unregisterProfileProvider":
			return { providerId: Args[0] };

		case "$getCommands":
			return {};

		case "$showMessage":
			return {
				commands: Args[3],

				message: Args[1],

				options: Args[2],

				severity: Args[0],
			};

		case "$showTextDocument":
		case "$tryShowTextDocument": {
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

		case "$startFileSearch":
		case "$findFiles":
			return {
				exclude: Args[2],

				folder: Args[1],

				include: Args[0],

				maxResults: Args[3],
			};

		case "$startTextSearch":
		case "$findTextInFiles":
			return {
				folder: Args[1],

				options: Args[2],

				pattern: Args[0],
			};

		case "$saveAll":
			return { includeUntitled: Args[0] };

		default:
			return Args;
	}
};
