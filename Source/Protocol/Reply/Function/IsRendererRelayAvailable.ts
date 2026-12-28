/**
 * # Cocoon/Source/Protocol/Reply/Function/IsRendererRelayAvailable.ts: whether raw ext-host frames currently reach the stock renderer.
 *
 * @module Protocol/Reply/Function/IsRendererRelayAvailable
 */

import ReplyState from "../Value/ReplyState.js";

/** True while an ext-host sink is attached for raw relay to the stock renderer. */
export default (): boolean => ReplyState.RendererRelayAvailable;
