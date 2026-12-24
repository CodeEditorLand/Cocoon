/**
 * # Cocoon/Source/Protocol/Reverse/SCM/Route/ScmNotificationRoutes.ts: ScmNotificationRoutes.
 *
 * @module Protocol/Reverse/SCM/Route/ScmNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import ScmInputBoxValueRoute from "../Function/ScmInputBoxValueRoute.js";

import ScmSelectedSourceControlRoute from "../Function/ScmSelectedSourceControlRoute.js";

/** SCM workbench -> ext-host notification routes. */

const ScmNotificationRoutes: Record<string, ReverseRoute> = {
	$onInputBoxValueChange: ScmInputBoxValueRoute(),

	$setSelectedSourceControl: ScmSelectedSourceControlRoute(),

	ExtHostSCM$onInputBoxValueChange: ScmInputBoxValueRoute(),

	ExtHostSCM$setSelectedSourceControl: ScmSelectedSourceControlRoute(),
};

export default ScmNotificationRoutes;
