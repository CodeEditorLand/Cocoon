/**
 * # Cocoon/Source/Protocol/MainContext.ts: explicit MainContext handler boundary.
 *
 * @module Protocol/MainContext
 *
 * ## Contract
 *
 * - `SurfaceOf(Name) -> string`: exact Water surface ID `ExtHostRPC/<Shape>` for
 *   a `MainContext` identifier.
 * - `NativeHandlers`: the only hand-written `MainThread*Shape` replies, keyed by
 *   exact `<Surface>/$method`; each entry is one bootstrap reply Cocoon owns.
 * - `Classify(Name, Method) -> Classification`: returns `Kind: "Native"` for a
 *   `NativeHandlers` entry, else `Kind: "Discard"` with a non-empty
 *   `Cocoon:MainContext:UnimplementedBootstrap:<surface>/$<method>` reason.
 * - `RegisterMainContext(RPC, MainContext, Ledger?) -> Ledger`: registers one
 *   proxy handler per identifier; every method call resolves through `Classify`;
 *   a `Discard` records its reason and answers `undefined` (never a silent
 *   default without a reason).
 * - `Ledger`: native/discard call counts, per-surface rows and recorded discard
 *   reasons; `Snapshot(Ledger)` returns plain JSON for the debug server and
 *   gates.
 * - `MUST` keep method names identical to the Rest output `MainContext`; the
 *   `Test/MainContext.test.ts` gate proves 89 identifiers / 565 `$` methods
 *   against Water `Target/Protocol.json`.
 *
 * ## Limits
 *
 * - Does not implement real `MainThread*Shape` behaviour: only six bootstrap
 *   replies are native; every other method is an explicit `Discard` until a
 *   Cocoon Tile replaces it.
 * - Does not validate names at runtime; the gate test owns name coverage.
 * - `Ledger` lives in memory only; it is exposed through `Debug/Server`
 *   `/health` `bridge.MainContext` and the gate receipt, not persisted by this
 *   module.
 */

/** Classification kind of one `MainContext` method. */
export type Kind = "Native" | "Discard";

/** Exact Water surface ID for one `MainContext` identifier. */
export function SurfaceOf(Name: string): string {
	return `ExtHostRPC/${Name}`;
}

/** Classification of one `MainContext` method. */
export interface Classification {
	readonly Surface: string;

	readonly Method: string;

	readonly Kind: Kind;

	readonly Reason: string;
}

/** One native handler. */
export type Handler = (...Arguments: any[]) => any;

/**
 * The six bootstrap replies Cocoon owns, keyed by exact `<Surface>/$method`.
 *
 * Every entry is a minimal reply the vanilla extension host needs to finish
 * activation; anything else is a `Discard`, not a silent default.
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

/** Classifies one `MainContext` method as `Native` or `Discard` with a reason. */
export function Classify(Name: string, Method: string): Classification {
	const Surface = SurfaceOf(Name);

	if (Object.hasOwn(NativeHandlers, `${Surface}/${Method}`)) {
		return { Kind: "Native", Method, Reason: "", Surface };
	}

	return {
		Kind: "Discard",

		Method,

		Reason: `Cocoon:MainContext:UnimplementedBootstrap:${Surface}/${Method}`,

		Surface,
	};
}

/** In-memory call ledger for the MainContext boundary. */
export interface Ledger {
	Native: number;

	Discard: number;

	Surfaces: Record<string, { Native: number; Discard: number }>;

	Reasons: Record<string, string>;
}

/** Creates an empty ledger. */
export function NewLedger(): Ledger {
	return { Discard: 0, Native: 0, Reasons: {}, Surfaces: {} };
}

/** Plain JSON view of a ledger for the debug server and gates. */
export function Snapshot(Ledger: Ledger): Record<string, unknown> {
	return {
		Discard: Ledger.Discard,

		Native: Ledger.Native,

		Reasons: { ...Ledger.Reasons },

		Surfaces: { ...Ledger.Surfaces },
	};
}

/**
 * Registers one RPC handler per `MainContext` identifier.
 *
 * Every method resolves through `Classify`; a `Discard` records its reason in
 * the ledger and answers `undefined`. Returns the ledger for inspection.
 */
export function RegisterMainContext(
	RPC: any,

	MainContext: any,

	Ledger: Ledger = NewLedger(),
): Ledger {
	for (const [Name, Identifier] of Object.entries(MainContext)) {
		const Handler = new Proxy(
			{},

			{
				get(_Target, Property) {
					if (Property === "then" || typeof Property !== "string") {
						return undefined;
					}

					return (...Arguments: any[]) => {
						const Row = Classify(Name, Property);

						const Count = (Ledger.Surfaces[Row.Surface] ??= {
							Discard: 0,

							Native: 0,
						});

						if (Row.Kind === "Native") {
							Count.Native += 1;

							Ledger.Native += 1;

							return NativeHandlers[
								`${Row.Surface}/${Property}`
							]!(...Arguments);
						}

						Count.Discard += 1;

						Ledger.Discard += 1;

						Ledger.Reasons[`${Row.Surface}/${Property}`] =
							Row.Reason;

						return Promise.resolve(undefined);
					};
				},
			},
		);

		RPC.set(Identifier, Handler);
	}

	return Ledger;
}
