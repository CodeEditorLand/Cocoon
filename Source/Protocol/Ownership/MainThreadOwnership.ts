/**
 * # Cocoon/Source/Protocol/Ownership/MainThreadOwnership.ts: single ownership policy for ext-host MainThread calls.
 *
 * @module Protocol/Ownership/MainThreadOwnership
 *
 * ## Contract
 *
 * - `LookupMainThreadOwnership(Surface, Method) -> { Owner, Reason }`: classifies
 *   one ext-host MainThread call as `StockRenderer`, `Mountain`, or `Split`.
 *   `Surface` is optional because the raw ext-host frame carries only the method
 *   name; pass `undefined` for that lookup.
 * - `ShouldRelayToRenderer(Decision)`: true for `StockRenderer` and `Split`
 *   (the raw frame reaches the stock renderer); false for `Mountain`.
 * - `ShouldForwardToMountain(Decision)`: true for `Mountain` and `Split` (Cocoon
 *   Relay forwards to Mountain); false for `StockRenderer`.
 *
 * ## Why
 *
 * Ext-host MainThread calls reach both the stock renderer (raw relay) and
 * Cocoon Relay/Mountain/Sky. That double ownership duplicated CSS document
 * symbols and can duplicate every language provider, diagnostics writer and
 * decoration provider. This module is the one table both `QueueExtHostReply`
 * (raw relay) and `CreateRelay` (Mountain forwarding) consult so each method
 * has one owner.
 *
 * ## Ownership meanings
 *
 * - `StockRenderer`: the raw frame relays to the renderer's stock MainThread
 *   service; Cocoon Relay returns resolved `undefined` without contacting
 *   Mountain. Only safe void registration/unregistration/change methods belong
 *   here. Request/result methods must stay `Split` until a renderer-reply-only
 *   wait exists, because returning `undefined` would settle the ext-host call
 *   with the wrong value.
 * - `Mountain`: Cocoon Relay forwards to Mountain; the raw frame is withheld
 *   from the renderer. Provider-invocation methods (`provide*` / `prepare*`)
 *   are Mountain-owned: they are not ext-host MainThread registrations.
 * - `Split`: explicit transitional dual path — raw frame relays AND Cocoon
 *   Relay forwards to Mountain. Used for request/result methods, event wires
 *   whose ownership is not settled, output channels whose `$register` returns
 *   an awaited channel id, and every unclassified MainThread method so behavior
 *   is unchanged until it is audited.
 *
 * ## Limits
 *
 * - MainThread methods not listed in the explicit tables default to `Split`
 *   (preserve current behavior); only the audited first batch is single-owner.
 * - Method names are case-sensitive wire names; a leading `$` is ignored.
 * - Non-MainThread surfaces always forward to Mountain and never participate in
 *   the raw MainThread relay policy.
 */

export type MainThreadOwner = "StockRenderer" | "Mountain" | "Split";

export interface MainThreadOwnershipDecision {
	readonly Owner: MainThreadOwner;

	readonly Reason: string;
}

/** The 35 MainThreadLanguageFeatures registrations handled by stock MainThreadLanguageFeatures. */
const StockRendererLanguageMethods: ReadonlySet<string> = new Set([
	"registerDocumentSymbolProvider",

	"registerStructuralDiffProvider",

	"registerCodeLensSupport",

	"registerDefinitionSupport",

	"registerDeclarationSupport",

	"registerImplementationSupport",

	"registerTypeDefinitionSupport",

	"registerHoverProvider",

	"registerEvaluatableExpressionProvider",

	"registerInlineValuesProvider",

	"registerDocumentHighlightProvider",

	"registerMultiDocumentHighlightProvider",

	"registerLinkedEditingRangeProvider",

	"registerReferenceSupport",

	"registerCodeActionSupport",

	"registerPasteEditProvider",

	"registerDocumentFormattingSupport",

	"registerRangeFormattingSupport",

	"registerOnTypeFormattingSupport",

	"registerNavigateTypeSupport",

	"registerRenameSupport",

	"registerNewSymbolNamesProvider",

	"registerDocumentSemanticTokensProvider",

	"registerDocumentRangeSemanticTokensProvider",

	"registerCompletionsProvider",

	"registerInlineCompletionsSupport",

	"registerSignatureHelpProvider",

	"registerInlayHintsProvider",

	"registerDocumentLinkProvider",

	"registerDocumentColorProvider",

	"registerFoldingRangeProvider",

	"registerSelectionRangeProvider",

	"registerCallHierarchyProvider",

	"registerTypeHierarchyProvider",

	"registerDocumentOnDropEditProvider",

	"unregister",
]);

/** MainThreadDiagnosticsShape methods owned by stock MainThreadDiagnostics. */
const StockRendererDiagnosticsMethods: ReadonlySet<string> = new Set([
	"changeMany",

	"clear",
]);

/** MainThreadDecorationsShape methods owned by stock MainThreadDecorations. */
const StockRendererDecorationsMethods: ReadonlySet<string> = new Set([
	"registerDecorationProvider",

	"unregisterDecorationProvider",

	"onDidChange",
]);

/** Explicit Split methods whose ownership decision is intentionally deferred. */
const SplitLanguageMethods: ReadonlySet<string> = new Set([
	"emitCodeLensEvent",

	"emitInlineValuesEvent",

	"emitDocumentSemanticTokensEvent",

	"emitDocumentRangeSemanticTokensEvent",

	"emitInlayHintsEvent",

	"emitFoldingRangeEvent",

	"emitInlineCompletionsChange",

	"emitInlineCompletionModelInfoChange",

	"emitInlineCompletionProviderOptionsChange",

	"resolvePasteFileData",

	"resolveDocumentOnDropFileData",

	"setLanguageConfiguration",
]);

/** MainThreadOutputServiceShape methods kept Split because `$register` returns an awaited channel id. */
const SplitOutputMethods: ReadonlySet<string> = new Set([
	"register",

	"update",

	"reveal",

	"show",

	"close",

	"dispose",
]);

/** Strips `ExtHostRPC/` and a trailing `Shape` from a Relay surface name. */
const NormalizeSurface = (Surface: string | undefined): string | undefined => {
	if (!Surface) return undefined;

	const Bare = Surface.startsWith("ExtHostRPC/")
		? Surface.slice("ExtHostRPC/".length)
		: Surface;

	return Bare.endsWith("Shape") ? Bare.slice(0, -"Shape".length) : Bare;
};

/** Strips the proxy `$` prefix from a wire method name. */
const NormalizeMethod = (Method: string): string =>
	Method.startsWith("$") ? Method.slice(1) : Method;

const Decision = (
	Owner: MainThreadOwner,

	Reason: string,
): MainThreadOwnershipDecision => ({ Owner, Reason });

/**
 * Looks up the single ownership policy for one ext-host MainThread call.
 * Pass `Surface = undefined` for a raw ext-host frame, which has no shape name.
 */
export const LookupMainThreadOwnership = (
	Surface: string | undefined,

	Method: string,
): MainThreadOwnershipDecision => {
	const Shape = NormalizeSurface(Surface);

	const Name = NormalizeMethod(Method);

	if (Shape !== undefined && !Shape.startsWith("MainThread")) {
		return Decision(
			"Mountain",

			`non-MainThread surface ${Shape}: only Mountain forwarding applies`,
		);
	}

	if (Shape === "MainThreadLanguageFeatures" || Shape === undefined) {
		if (StockRendererLanguageMethods.has(Name)) {
			return Decision(
				"StockRenderer",

				`${Shape ?? "raw frame"} ${Name}: stock MainThreadLanguageFeatures owns provider registration`,
			);
		}

		if (Name.startsWith("provide") || Name.startsWith("prepare")) {
			return Decision(
				"Mountain",

				`${Shape ?? "raw frame"} ${Name}: provider invocation is Mountain-owned, not an ext-host registration`,
			);
		}

		if (SplitLanguageMethods.has(Name)) {
			return Decision(
				"Split",

				`${Shape ?? "raw frame"} ${Name}: event/request wire stays Split (raw relay plus Mountain forwarding)`,
			);
		}
	}

	if (Shape === "MainThreadDiagnostics" || Shape === undefined) {
		if (StockRendererDiagnosticsMethods.has(Name)) {
			return Decision(
				"StockRenderer",

				`${Shape ?? "raw frame"} ${Name}: stock MainThreadDiagnostics owns marker updates`,
			);
		}
	}

	if (Shape === "MainThreadDecorations" || Shape === undefined) {
		if (StockRendererDecorationsMethods.has(Name)) {
			return Decision(
				"StockRenderer",

				`${Shape ?? "raw frame"} ${Name}: stock MainThreadDecorations owns decoration providers`,
			);
		}
	}

	if (Shape === "MainThreadOutputService" && SplitOutputMethods.has(Name)) {
		return Decision(
			"Split",

			`${Shape} ${Name}: output registration returns an awaited channel id; keep Mountain forwarding until a renderer-reply-only wait exists`,
		);
	}

	return Decision(
		"Split",

		Shape
			? `unclassified ${Shape} method ${Name}: preserve raw relay and Mountain forwarding`
			: `unclassified ext-host method ${Name}: preserve raw relay and Mountain forwarding`,
	);
};

/** Whether the raw ext-host frame must be relayed to the stock renderer. */
export const ShouldRelayToRenderer = (
	DecisionValue: MainThreadOwnershipDecision,
): boolean => DecisionValue.Owner !== "Mountain";

/** Whether Cocoon Relay must forward the call to Mountain. */
export const ShouldForwardToMountain = (
	DecisionValue: MainThreadOwnershipDecision,
): boolean => DecisionValue.Owner !== "StockRenderer";

/** Policy table sizes for tests and reports. */
export const MainThreadOwnershipCounts = {
	LanguageStockRenderer: StockRendererLanguageMethods.size,

	DiagnosticsStockRenderer: StockRendererDiagnosticsMethods.size,

	DecorationsStockRenderer: StockRendererDecorationsMethods.size,

	LanguageSplit: SplitLanguageMethods.size,

	OutputSplit: SplitOutputMethods.size,
} as const;
