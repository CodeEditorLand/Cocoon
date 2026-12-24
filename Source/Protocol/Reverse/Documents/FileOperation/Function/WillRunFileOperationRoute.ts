/**
 * # Cocoon/Source/Protocol/Reverse/Documents/FileOperation/Function/WillRunFileOperationRoute.ts: WillRunFileOperationRoute.
 *
 * @module Protocol/Reverse/Documents/FileOperation/Function/WillRunFileOperationRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import ParticipantTimeoutOf from "../../../Provider/Function/ParticipantTimeoutOf.js";

import FileOperationOf from "./FileOperationOf.js";

import FileTargetsOf from "./FileTargetsOf.js";

import RenamedFilesOf from "./RenamedFilesOf.js";

/** Builds the shared `$onWillRunFileOperation` request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$onWillRunFileOperation",

		Run: async (Payload: any, State: ReverseState) => {
			const Operation = FileOperationOf(Payload);

			const FilesPayload = Array.isArray(Payload)
				? { files: Payload[1] }
				: { files: Payload?.files };

			const Files =
				Operation === 2
					? RenamedFilesOf(
							FilesPayload,

							"$onWillRunFileOperation",
						)
					: FileTargetsOf(
							FilesPayload,

							"$onWillRunFileOperation",
						);

			const Timeout = ParticipantTimeoutOf(Payload);

			const Events = ProxyOf(State, "ExtHostFileSystemEventService");

			return Events.$onWillRunFileOperation(
				Operation,

				Files,

				Timeout,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostFileSystemEventService",
	};
};
