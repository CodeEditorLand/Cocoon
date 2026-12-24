/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Route/ScmRequestRoutes.ts: ScmRequestRoutes.
 *
 * @module Protocol/Reverse/SCM/Route/ScmRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import ScmExecuteResourceCommandRoute from "../Function/ScmExecuteResourceCommandRoute.js";

/** SCM resource-command request routes. */

const ScmRequestRoutes: Record<string, ReverseRoute> = {
	$executeResourceCommand: ScmExecuteResourceCommandRoute(),

	ExtHostSCM$executeResourceCommand: ScmExecuteResourceCommandRoute(),
};

export default ScmRequestRoutes;
