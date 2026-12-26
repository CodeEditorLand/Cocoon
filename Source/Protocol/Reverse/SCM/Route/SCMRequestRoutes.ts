/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Route/SCMRequestRoutes.ts: SCMRequestRoutes.
 *
 * @module Protocol/Reverse/SCM/Route/SCMRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import SCMExecuteResourceCommandRoute from "../Function/SCMExecuteResourceCommandRoute.js";

/** SCM resource-command request routes. */

const SCMRequestRoutes: Record<string, ReverseRoute> = {

	$executeResourceCommand: SCMExecuteResourceCommandRoute(),

	ExtHostSCM$executeResourceCommand: SCMExecuteResourceCommandRoute(),
};

export default SCMRequestRoutes;
