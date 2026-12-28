/**
 * # Cocoon/Source/Protocol/MainContext/Value/RendererOwnedShapes.ts: main-thread shapes whose calls belong to the renderer.
 *
 * @module Protocol/MainContext/Value/RendererOwnedShapes
 *
 * The stock workbench registers its own main-thread services on the renderer
 * side of the extension-host RPC protocol. The extension host's outgoing calls
 * for these surfaces must therefore reach the renderer instead of being
 * answered by Cocoon's Mountain relay: the relay has no descriptor factories,
 * debug configuration providers, adapter handles or DAP session state for the
 * renderer's `DebugService`.
 *
 * `MainThreadDebugServiceShape` is the only deferred surface: every call is
 * left unanswered by Cocoon so the renderer's reply resolves the ext-host
 * request (the ext-host frame is already forwarded to the renderer through
 * `extensionHostReply`). A deferred actor never settles; it exists only so
 * Cocoon's RPC protocol sends the acknowledgement and does not reject the call
 * with `Unknown actor` before the renderer answers.
 *
 * ## Limits
 *
 * - Deferral is safe only for request/reply and notification methods that the
 *   renderer actually handles. A surface listed here without a renderer actor
 *   leaves the extension host call pending forever.
 * - A pending actor is not counted as `Relay` in the MainContext ledger.
 */

/** Surface IDs whose ext-host calls are answered by the renderer, not Cocoon. */
const RendererOwnedShapes: ReadonlySet<string> = new Set([
	"ExtHostRPC/MainThreadDebugServiceShape",
]);

export default RendererOwnedShapes;
