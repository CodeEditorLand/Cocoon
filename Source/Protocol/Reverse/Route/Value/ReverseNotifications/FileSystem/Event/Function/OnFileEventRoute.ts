/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/FileSystem/Event/Function/OnFileEventRoute.ts: OnFileEventRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/FileSystem/Event/Function/OnFileEventRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FileWatcherEventsOf from "../../../../../../FileSystem/Event/Function/FileWatcherEventsOf.js";

/** Builds the `$onFileEvent` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onFileEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Events = FileWatcherEventsOf(Payload, "$onFileEvent");

			await ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			).$onFileEvent(Events);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	};
};
