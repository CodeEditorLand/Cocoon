/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/FileOperation/Function/AcceptDidCreateFilesRoute.ts: AcceptDidCreateFilesRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/FileOperation/Function/AcceptDidCreateFilesRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FileTargetsOf from "../../../../../../Documents/FileOperation/Function/FileTargetsOf.js";

/** Builds the `$acceptDidCreateFiles` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = FileTargetsOf(
				Payload,

				"$acceptDidCreateFiles",
			);

			// FileOperation.CREATE = 0.
			await ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			).$onDidRunFileOperation(0, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	};
};
