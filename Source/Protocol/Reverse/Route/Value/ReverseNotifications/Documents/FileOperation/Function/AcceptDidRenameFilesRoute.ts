/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/FileOperation/Function/AcceptDidRenameFilesRoute.ts: AcceptDidRenameFilesRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/FileOperation/Function/AcceptDidRenameFilesRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import RenamedFilesOf from "../../../../../../Documents/FileOperation/Function/RenamedFilesOf.js";

/** Builds the `$acceptDidRenameFiles` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Files = RenamedFilesOf(
				Payload,

				"$acceptDidRenameFiles",
			);

			// FileOperation.MOVE = 2.
			await ProxyOf(
				State,

				"ExtHostFileSystemEventService",
			).$onDidRunFileOperation(2, Files);

			return undefined;
		},

		Shape: "ExtHostFileSystemEventService",
	};
};
