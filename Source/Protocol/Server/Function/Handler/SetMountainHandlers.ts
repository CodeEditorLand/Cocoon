/**
 * # Cocoon/Source/Protocol/Server/Function/Handler/SetMountainHandlers.ts: replaces the exported handler boundaries.
 *
 * @module Protocol/Server/Function/Handler/SetMountainHandlers
 */

import type MountainNotificationHandler from "../../Type/MountainNotificationHandler.js";

import type MountainRequestHandler from "../../Type/MountainRequestHandler.js";

import State from "../../Value/State.js";

/** Replaces the exported handler boundaries (request and/or notification). */
export default (Handlers: {
	Request?: MountainRequestHandler;

	Notification?: MountainNotificationHandler;
}): void => {

	if (Handlers.Request) {
		State.HandleMountainRequest = Handlers.Request;
	}

	if (Handlers.Notification) {
		State.HandleMountainNotification = Handlers.Notification;
	}
};
