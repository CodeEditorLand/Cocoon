/**
 * # Cocoon/Source/Protocol/Server/Function/Handler/HandleMountainRequest.ts: request handler boundary.
 *
 * @module Protocol/Server/Function/Handler/HandleMountainRequest
 */

import type MountainRequestHandler from "../../Type/MountainRequestHandler.js";

import State from "../../Value/State.js";

/** Default request handler: explicit NOT_FOUND instead of hanging. */
const HandleMountainRequest: MountainRequestHandler = async (
	Method,

	Parameters,

	Token,
) => State.HandleMountainRequest(Method, Parameters, Token);

export default HandleMountainRequest;
