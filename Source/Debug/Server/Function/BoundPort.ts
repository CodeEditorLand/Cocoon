/**
 * # Cocoon/Source/Debug/Server/Function/BoundPort.ts: actual or configured server port.
 *
 * @module Cocoon/Debug/Server/Function/BoundPort
 */

import State from "../Value/State.js";

import CocoonPort from "./CocoonPort.js";

/** Returns the bound address port, else the configured Cocoon port. */
export default (): number => {

	const Address = State.ServerInstance?.address();

	return Address && typeof Address !== "string" ? Address.port : CocoonPort();
};
