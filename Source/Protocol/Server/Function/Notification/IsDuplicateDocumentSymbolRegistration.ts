/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/IsDuplicateDocumentSymbolRegistration.ts: skips relaying renderer-duplicate CSS document-symbol registrations.
 *
 * @module Protocol/Server/Function/Notification/IsDuplicateDocumentSymbolRegistration
 *
 * ## Contract
 *
 * - `IsDuplicateDocumentSymbolRegistration(Bytes) -> boolean`: true only for an
 *   RPCProtocol request frame (simple JSON args, types 1-2) whose method is
 *   `$registerDocumentSymbolProvider` with a non-empty selector whose every
 *   language is in the CSS family (`css`, `scss`, `less`), or a
 *   `$unregister(handle)` / `$unregisterDocumentSymbolProvider(handle)` whose
 *   handle was previously skipped on this ext-host connection.
 * - Tracks skipped handles in a per-connection `Set<number>`.
 * - `ResetSkippedDocumentSymbolHandles()`: clears the tracked handles; called
 *   by `AttachExtHost` and `DetachExtHost` when the ext-host session changes.
 *
 * ## Why
 *
 * Cocoon's `RunPort` RPCProtocol already handles every ext-host
 * `$registerDocumentSymbolProvider` request and registers the provider with
 * Mountain (`LanguageFeatures/MainRegistration.rs`). For CSS, Sky's wildcard
 * renderer provider serves the symbols, so relaying the registration too would
 * make the stock `MainThreadLanguageFeatures` register a second Monaco provider
 * and quick outline showed every CSS symbol twice. JS/TS/JSON outlines depend
 * on the stock renderer registration and must keep relaying. Their generic
 * `$unregister(handle)` frames must relay as well, which is why unregister
 * frames are skipped only for handles this filter actually suppressed.
 *
 * ## Limits
 *
 * - Wire layout is RPCProtocol's simple-JSON request frame:
 *   type(1) + req(4) + rpcId(1) + methodLength(1) + method bytes +
 *   argsLength(4 BE) + args JSON string. Mixed-arg frames (types 3-4),
 *   reply/acknowledge frames, short/malformed frames, and unparseable args
 *   return false and relay unchanged.
 * - A selector containing any non-CSS language (including `*` or a missing
 *   language) is not skipped.
 */

const Decoder = new TextDecoder();

const CssLanguages = new Set(["css", "scss", "less"]);

const SkippedHandles = new Set<number>();

/** Clears the CSS document-symbol handles skipped on the previous connection. */
export const ResetSkippedDocumentSymbolHandles = (): void => {
	SkippedHandles.clear();
};

interface RequestFrame {
	Method: string;

	Arguments: unknown[];
}

/** Parses a simple-JSON RPCProtocol request frame; undefined for anything else. */
const ParseRequest = (Bytes: Uint8Array): RequestFrame | undefined => {
	const Type = Bytes[0] ?? 0;

	if (Type !== 1 && Type !== 2) return undefined;

	if (Bytes.length < 7) return undefined;

	const MethodLength = Bytes[6] ?? 0;

	const ArgsLengthOffset = 7 + MethodLength;

	if (MethodLength === 0 || Bytes.length < ArgsLengthOffset + 4) {
		return undefined;
	}

	const ArgsLength = new DataView(
		Bytes.buffer,

		Bytes.byteOffset,

		Bytes.byteLength,
	).getUint32(ArgsLengthOffset, false);

	const ArgsOffset = ArgsLengthOffset + 4;

	if (Bytes.length < ArgsOffset + ArgsLength) return undefined;

	let Arguments: unknown;

	try {
		Arguments = JSON.parse(
			Decoder.decode(Bytes.subarray(ArgsOffset, ArgsOffset + ArgsLength)),
		);
	} catch {
		return undefined;
	}

	if (!Array.isArray(Arguments)) return undefined;

	return {
		Method: Decoder.decode(Bytes.subarray(7, ArgsLengthOffset)),

		Arguments,
	};
};

/** The numeric handle in argument 0, or undefined. */
const HandleOf = (Arguments: unknown[]): number | undefined => {
	const Handle = Arguments[0];

	return typeof Handle === "number" &&
		Number.isFinite(Handle) &&
		Handle > 0
		? Handle
		: undefined;
};

/** Whether a selector is non-empty and every entry is a CSS-family language. */
const IsCssOnlySelector = (Selector: unknown): boolean => {
	const Entries = Array.isArray(Selector) ? Selector : [Selector];

	if (Entries.length === 0) return false;

	for (const Entry of Entries) {
		let Language: unknown;

		if (typeof Entry === "string") {
			Language = Entry;
		} else if (Entry && typeof Entry === "object") {
			Language = (Entry as { language?: unknown }).language;
		} else {
			return false;
		}

		if (
			typeof Language !== "string" ||
			!CssLanguages.has(Language.toLowerCase())
		) {
			return false;
		}
	}

	return true;
};

/** Whether a frame must be withheld from the renderer relay. */
export default (Bytes: Uint8Array): boolean => {
	const Request = ParseRequest(Bytes);

	if (!Request) return false;

	const { Method, Arguments } = Request;

	if (Method === "$registerDocumentSymbolProvider") {
		const Handle = HandleOf(Arguments);

		if (Handle === undefined) return false;

		if (IsCssOnlySelector(Arguments[1])) {
			SkippedHandles.add(Handle);

			return true;
		}

		SkippedHandles.delete(Handle);

		return false;
	}

	if (
		Method === "$unregister" ||
		Method === "$unregisterDocumentSymbolProvider"
	) {
		const Handle = HandleOf(Arguments);

		return Handle !== undefined && SkippedHandles.delete(Handle);
	}

	return false;
};
