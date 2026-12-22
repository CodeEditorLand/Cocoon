/**
 * # Cocoon/Source/Protocol/MainContext.ts: explicit MainContext handler boundary.
 *
 * @module Protocol/MainContext
 *
 * ## Contract
 *
 * - `SurfaceOf(Name) -> string`: exact Water surface ID `ExtHostRPC/<Shape>` for
 *   a `MainContext` identifier.
 * - `Generated`: summary of the Water Emit generated table
 *   (`Configuration/Generated/MainContext.ts`): `Shapes` 89, `Methods` 565,
 *   `Relay` 565, `Upstream` 0 and `Digest`; the generated rows are the
 *   authority for the identifier/method set and the Water-owned classification
 *   (every declared method is `Relay` by default; `Upstream` is reserved and
 *   no longer emitted).
 * - `NativeHandlers`: the six Cocoon-owned bootstrap replies, keyed by exact
 *   `<Surface>/$method`; an explicit authored override on top of the generated
 *   table (`Native` kind), not a classification table.
 * - `Classify(Name, Method) -> Classification`: `Kind: "Native"` for a
 *   `NativeHandlers` key; else the generated method row kind (`"Relay"` or
 *   `"Upstream"`) with the generated `Evidence` and a non-empty reason
 *   (`Cocoon:MainContext:Relay:<surface>/$<method>` /
 *   `Cocoon:MainContext:Upstream:<surface>/$<method>`); an unknown method is an
 *   explicit `"Discard"` with `Cocoon:MainContext:Unknown:<surface>/$<method>`.
 * - `RegisterMainContext(RPC, MainContext, Ledger?, Relay?, Telemetry?,
 *   Classifier?) -> Ledger`: registers one proxy handler per identifier; every
 *   method call resolves through `Classify` (or the optional `Classifier`
 *   override, defaulting to the generated `Classify`); `Native` calls its handler; `Relay` calls the optional `Relay`
 *   hook when supplied (forward to Mountain/Vine; a rejection records
 *   `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` and
 *   propagates, except a Mountain "method not found"/Unimplemented rejection
 *   (`-32601`, `Unimplemented` or `Method ... not found`), which records
 *   `Cocoon:MainContext:Relay:Passthrough:<surface>/$<method>:<detail>` and
 *   resolves `undefined`) or records its no-transport reason and answers
 *   `undefined`;
 *   `Upstream`/`Discard` record their reason and answer `undefined` (never a
 *   silent default without a reason). `Main.ts` wires `CreateRelay()` from
 *   `Protocol/Relay.ts` as the hook.
 * - A `Relay` result is returned unchanged. For
 *   `ExtHostRPC/MainThreadTreeViewsShape/$resolveDropFileData`, `Protocol/Relay`
 *   already revives the JSON reply into a vanilla `VSBuffer`, so the ext-host
 *   `RPCProtocol` serializes it as `ReplyOKVSBuffer` and the ext host receives
 *   a real `Uint8Array` on `.buffer`.
 * - `Ledger`: per-kind call counts (`Native`, `Relay`, `Upstream`, `Discard`),
 *   per-surface rows and recorded reasons; `Snapshot(Ledger)` returns plain JSON
 *   for the debug server and gates.
 * - `MUST` keep method names identical to the Rest output `MainContext`; the
 *   `Test/MainContext.test.ts` gate proves 89 identifiers / 565 `$` methods
 *   against Water `Target/Protocol.json` and the generated table digest.
 *
 * ## Limits
 *
 * - Does not implement real `MainThread*Shape` behaviour: only six bootstrap
 *   replies are native; `Relay` methods forward when a `Relay` hook is
 *   supplied, and methods Mountain's `ProcessMountainRequest` routes do not
 *   map degrade through the `Passthrough` reason to `undefined`.
 */

import {
	DIGEST,
	Find_Method,
	MAIN_CONTEXT_COUNT,
	METHOD_COUNT,
	RELAY_COUNT,
	UPSTREAM_COUNT,
} from "../../Configuration/Generated/MainContext.js";

/** Classification kind of one `MainContext` method. */
export type Kind = "Native" | "Relay" | "Discard" | "Upstream";

/**
 * Generated shape name for one runtime `MainContext` key or generated shape.
 *
 * The compiled `extHost.protocol.js` keys are interface-free names
 * (`MainThreadCommands`, `MainThreadChatAgents2`, `MainThreadDialogs`), while
 * the Water-generated table uses TypeScript interface names
 * (`MainThreadCommandsShape`, `MainThreadChatAgentsShape2`,
 * `MainThreadDiaglogsShape`). Normalize both spellings so runtime calls hit
 * the generated rows instead of classifying as `Discard`.
 */
export function ShapeOf(Name: string): string {
	if (Name.endsWith("Shape") || /Shape\d+$/.test(Name)) return Name;

	// Upstream identifier typo: the runtime key is `MainThreadDialogs` while
	// the proxy identifier (and generated shape) spells it `Diaglogs`.
	if (Name === "MainThreadDialogs") return "MainThreadDiaglogsShape";

	const Trailing = /^(.*?)(\d+)$/.exec(Name);

	if (Trailing) return `${Trailing[1]}Shape${Trailing[2]}`;

	return `${Name}Shape`;
}

/** Exact Water surface ID for one `MainContext` identifier or shape. */
export function SurfaceOf(Name: string): string {

	return `ExtHostRPC/${ShapeOf(Name)}`;
}

/** Classification of one `MainContext` method. */
export interface Classification {

	readonly Surface: string;

	readonly Method: string;

	readonly Kind: Kind;

	readonly Reason: string;

	readonly Evidence: string;
}

/** One native handler. */
export type Handler = (...Arguments: any[]) => any;

/** Optional relay transport hook (`Relay` methods forward to Mountain/Vine). */
export type RelayHook = (
	Surface: string,

	Method: string,

	Arguments: any[],
) => any;

/** Optional classifier override (defaults to generated `Classify`). */
export type Classifier = (Name: string, Method: string) => Classification;

/** Optional observer for vanilla telemetry calls (`$publicLog`/`$publicLog2`). */
export type TelemetryHook = (
	Surface: string,

	Method: string,

	Arguments: any[],
) => void;

/** Reason prefixes for non-native classifications. */
export const ReasonRules = {

	Discard: "Cocoon:MainContext:Discard:",

	Relay: "Cocoon:MainContext:Relay:",

	RelayFailed: "Cocoon:MainContext:Relay:Failed:",

	RelayPassthrough: "Cocoon:MainContext:Relay:Passthrough:",

	Unknown: "Cocoon:MainContext:Unknown:",

	Upstream: "Cocoon:MainContext:Upstream:",
} as const;

/** Summary of the Water Emit generated `MainContext.ts` table. */
export const Generated = {

	Digest: DIGEST,

	Methods: METHOD_COUNT,

	Relay: RELAY_COUNT,

	Shapes: MAIN_CONTEXT_COUNT,

	Upstream: UPSTREAM_COUNT,
} as const;

/**
 * The six bootstrap replies Cocoon owns, keyed by exact `<Surface>/$method`.
 *
 * Every entry is a minimal reply the vanilla extension host needs to finish
 * activation; the generated table supplies the identity/classification of every
 * other method.
 */
export const NativeHandlers: Readonly<Record<string, Handler>> = {

	"ExtHostRPC/MainThreadCommandsShape/$getCommands": () =>
		Promise.resolve([]),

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

	"ExtHostRPC/MainThreadExtensionServiceShape/$getExtension": () =>
		Promise.resolve(null),

	"ExtHostRPC/MainThreadLanguageModelToolsShape/$getTools": () =>
		Promise.resolve([]),

	"ExtHostRPC/MainThreadWindowShape/$getInitialState": () =>
		Promise.resolve({ isActive: true, isFocused: true }),
};

/** Classifies one `MainContext` method from the generated table. */
export function Classify(Name: string, Method: string): Classification {

	const Surface = SurfaceOf(Name);

	const Key = `${Surface}/${Method}`;

	if (Object.hasOwn(NativeHandlers, Key)) {
		return {
			Evidence: `NativeHandlers:${Key}`,

			Kind: "Native",

			Method,

			Reason: "",

			Surface,
		};
	}

	const GeneratedRow = Find_Method(Surface, Method);

	if (GeneratedRow) {
		const Kind = GeneratedRow.Kind;

		return {
			Evidence: GeneratedRow.Evidence,

			Kind,

			Method,

			Reason: `${ReasonRules[Kind]}${Key}`,

			Surface,
		};
	}

	return {
		Evidence: "Generated:missing",

		Kind: "Discard",

		Method,

		Reason: `${ReasonRules.Unknown}${Key}`,

		Surface,
	};
}

/** In-memory call ledger for the MainContext boundary. */
export interface Ledger {

	Native: number;

	Relay: number;

	Upstream: number;

	Discard: number;

	Surfaces: Record<
		string,

		{ Native: number; Relay: number; Upstream: number; Discard: number }

	>;

	Reasons: Record<string, string>;
}

/** Creates an empty ledger. */
export function NewLedger(): Ledger {

	return {
		Discard: 0,

		Native: 0,

		Reasons: {},

		Relay: 0,

		Surfaces: {},

		Upstream: 0,
	};
}

/** Plain JSON view of a ledger for the debug server and gates. */
export function Snapshot(Ledger: Ledger): Record<string, unknown> {

	return {
		Discard: Ledger.Discard,

		Generated: { ...Generated },

		Native: Ledger.Native,

		Reasons: { ...Ledger.Reasons },

		Relay: Ledger.Relay,

		Surfaces: { ...Ledger.Surfaces },

		Upstream: Ledger.Upstream,
	};
}

/** Extracts a human-readable message from a thrown value. */
function FailureMessage(Failure: unknown): string {

	return Failure instanceof Error ? Failure.message : String(Failure);
}

/**
 * Whether a Relay rejection means Mountain has no route for the method
 * (`-32601`, `Unimplemented` or `Method ... not found`), so the call can
 * degrade to `undefined` instead of failing the extension host.
 */
function IsUnmapped(Failure: unknown): boolean {

	const Message = FailureMessage(Failure);

	return (
		Message.includes("-32601") ||
		/unimplemented/i.test(Message) ||
		/method\b.*\bnot found/i.test(Message)
	);
}

/**
 * Registers one RPC handler per `MainContext` identifier.
 *
 * Every method resolves through `Classify`; non-native kinds record their
 * reason in the ledger. Returns the ledger for inspection.
 */
export function RegisterMainContext(
	RPC: any,

	MainContext: any,

	Ledger: Ledger = NewLedger(),

	Relay?: RelayHook,

	Telemetry?: TelemetryHook,

	Classifier: Classifier = Classify,
): Ledger {

	for (const [Name, Identifier] of Object.entries(MainContext)) {
		RPC.set(
			Identifier,

			new Proxy(
				{},

				{
					get(_Target, Property) {
						if (
							Property === "then" ||
							typeof Property !== "string"
						) {
							return undefined;
						}

						return (...Arguments: any[]) => {
							const Row = Classifier(Name, Property);

							const Count = (Ledger.Surfaces[Row.Surface] ??= {
								Discard: 0,

								Native: 0,

								Relay: 0,

								Upstream: 0,
							});

							const Key = `${Row.Surface}/${Property}`;

							if (
								Telemetry &&
								Row.Surface ===
									"ExtHostRPC/MainThreadTelemetryShape" &&
								(Property === "$publicLog" ||
									Property === "$publicLog2")
							) {
								try {
									Telemetry(Row.Surface, Property, Arguments);
								} catch {}
							}

							if (Row.Kind === "Native") {
								Count.Native += 1;

								Ledger.Native += 1;

								return NativeHandlers[Key]!(...Arguments);
							}

							if (Row.Kind === "Relay" && Relay) {
								Count.Relay += 1;

								Ledger.Relay += 1;

								const Record = (Failure: any) => {
									if (IsUnmapped(Failure)) {
										Ledger.Reasons[Key] =
											`${ReasonRules.RelayPassthrough}${Key}:${FailureMessage(Failure)}`;

										return undefined;
									}

									Ledger.Reasons[Key] =
										`${ReasonRules.RelayFailed}${Key}:${FailureMessage(Failure)}`;

									throw Failure;
								};

								try {
									const Result = Relay(
										Row.Surface,

										Property,

										Arguments,
									);

									if (
										Result &&
										typeof Result.then === "function"
									) {
										return Result.catch(Record);
									}

									return Result;
								} catch (Failure: any) {
									return Record(Failure);
								}
							}

							if (Row.Kind === "Relay") {
								Count.Relay += 1;

								Ledger.Relay += 1;
							} else if (Row.Kind === "Upstream") {
								Count.Upstream += 1;

								Ledger.Upstream += 1;
							} else {
								Count.Discard += 1;

								Ledger.Discard += 1;
							}

							Ledger.Reasons[Key] = Row.Reason;

							return Promise.resolve(undefined);
						};
					},
				},
			),
		);
	}

	return Ledger;
}
