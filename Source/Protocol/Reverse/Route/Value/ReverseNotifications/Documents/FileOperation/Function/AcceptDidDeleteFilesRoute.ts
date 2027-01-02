/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/FileOperation/Function/AcceptDidDeleteFilesRoute.ts: AcceptDidDeleteFilesRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/FileOperation/Function/AcceptDidDeleteFilesRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FileTargetsOf from "../../../../../../Documents/FileOperation/Function/FileTargetsOf.js";

/** Builds the `$acceptDidDeleteFiles` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = FileTargetsOf(
				Payload,

				"$acceptDidDeleteFiles",
			);

			// FileOperation.DELETE = 1.
			await ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			).$onDidRunFileOperation(1, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	};
};
