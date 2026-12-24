/**
 * # Cocoon/Source/Protocol/Server/Function/Handler/HandleMountainNotification.ts: notification handler boundary.
 *
 * @module Protocol/Server/Function/Handler/HandleMountainNotification
 */

import type MountainNotificationHandler from "../../Type/MountainNotificationHandler.js";

import State from "../../Value/State.js";

/** Default notification handler: explicit UNIMPLEMENTED instead of hanging. */
const HandleMountainNotification: MountainNotificationHandler = async (
	Method,

	Parameters,
) => State.HandleMountainNotification(Method, Parameters);

export default HandleMountainNotification;
