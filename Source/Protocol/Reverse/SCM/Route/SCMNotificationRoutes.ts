/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Route/SCMNotificationRoutes.ts: SCMNotificationRoutes.
 *
 * @module Protocol/Reverse/SCM/Route/SCMNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import SCMInputBoxValueRoute from "../Function/SCMInputBoxValueRoute.js";

import SCMSelectedSourceControlRoute from "../Function/SCMSelectedSourceControlRoute.js";

/** SCM workbench -> ext-host notification routes. */

const SCMNotificationRoutes: Record<string, ReverseRoute> = {

	$onInputBoxValueChange: SCMInputBoxValueRoute(),

	$setSelectedSourceControl: SCMSelectedSourceControlRoute(),

	ExtHostSCM$onInputBoxValueChange: SCMInputBoxValueRoute(),

	ExtHostSCM$setSelectedSourceControl: SCMSelectedSourceControlRoute(),
};

export default SCMNotificationRoutes;
