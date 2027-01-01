/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Value/ReverseRegistry.ts: ReverseRegistry.
 *
 * @module Protocol/Reverse/Core/Registry/Value/ReverseRegistry
 */

import CreateGeneratedRoutes from "../../Dispatch/Function/CreateGeneratedRoutes.js";

import CreateReverseRegistry from "../Function/CreateReverseRegistry.js";

import { ReverseRouteDescriptorRows } from "../Function/ReverseRouteDescriptors.js";

import {
	ReverseNotificationHandlers,
	ReverseRequestHandlers,
} from "./ReverseHandlerRows.js";

/** Runtime reverse dispatch tables derived from generated descriptors, generated adapters and descriptor-bound handler rows. */

export default CreateReverseRegistry(
	ReverseRouteDescriptorRows,

	CreateGeneratedRoutes("Notification"),

	CreateGeneratedRoutes("Request"),

	[
		...ReverseNotificationHandlers.Rows,

		...ReverseRequestHandlers.Rows,
	],

	{
		MissingDescriptors: [
			...ReverseNotificationHandlers.MissingDescriptors,

			...ReverseRequestHandlers.MissingDescriptors,
		],

		TargetMismatch: [
			...ReverseNotificationHandlers.TargetMismatch,

			...ReverseRequestHandlers.TargetMismatch,
		],
	},
);
