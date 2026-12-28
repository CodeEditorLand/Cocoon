/**
 * # Cocoon/Source/Protocol/MainContext/Value/RendererOwnedShapes.ts: retired runtime deferral list retained only for the Maintain inventory validator.
 *
 * @module Protocol/MainContext/Value/RendererOwnedShapes
 *
 * The generated `MainThreadProtocol` contract marks every renderer-reply-only
 * row with `StockReply: "AwaitRenderer"`, and the shared reply-routing owner
 * (`Protocol/Reply/ResolveReplyRoute` + `Protocol/MainContext`) reads that
 * generated field only. This file is NOT imported by any runtime module. It is
 * retained solely because `Maintain Validate Inventory_Drift` still reads it;
 * deleting it requires removing `Check_Renderer_Owned` from
 * `Element/Maintain/Configuration/Source/Validate/Check/Inventory_Drift.rs`
 * (patch reported by task-207).
 *
 * Every deferred call is registered through `Protocol/Reply`: Cocoon
 * acknowledges the ext-host request, the raw frame reaches the renderer
 * through `extensionHostReply`, and the renderer's reply settles the single
 * pending wait (with bounded timeout, cancellation and session-generation
 * isolation).
 *
 * ## Limits
 *
 * - This module has no runtime consumer and no ownership authority.
 */

/** Surface IDs whose ext-host calls are answered by the renderer, not Cocoon. */
const RendererOwnedShapes: ReadonlySet<string> = new Set([
	"ExtHostRPC/MainThreadDebugServiceShape",
]);

export default RendererOwnedShapes;
