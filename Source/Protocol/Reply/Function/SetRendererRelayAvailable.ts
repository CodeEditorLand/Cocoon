/**
 * # Cocoon/Source/Protocol/Reply/Function/SetRendererRelayAvailable.ts: marks whether the ext-host socket is attached for raw relay to the stock renderer.
 *
 * @module Protocol/Reply/Function/SetRendererRelayAvailable
 */

import ReplyState from "../Value/ReplyState.js";

/**
 * Records whether an ext-host sink is attached (`AttachExtHost`/`DetachExtHost`).
 * Without an attached sink no raw frame can reach the stock renderer, so
 * generated `AwaitRenderer` rows are refused with a typed `NoRendererSink`
 * error instead of being forwarded to Mountain, which unconditionally refuses
 * `MountainForward=false` MainThread rows.
 */
export default (Available: boolean): void => {
	ReplyState.RendererRelayAvailable = Available === true;
};
