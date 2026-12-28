/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Route/WillFileOperationRequestRoutes.ts: WillFileOperationRequestRoutes.
 *
 * @module Protocol/Reverse/Documents/Route/WillFileOperationRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import WillRunFileOperationRoute from "../FileOperation/Function/WillRunFileOperationRoute.js";

/** Reverse requests for workspace will-file-operation participants. */

const WillFileOperationRequestRoutes: Record<string, ReverseRoute> = {

	$onWillRunFileOperation: WillRunFileOperationRoute(),

	ExtHostFileSystemEventService$onWillRunFileOperation:
		WillRunFileOperationRoute(),
};

export default WillFileOperationRequestRoutes;
