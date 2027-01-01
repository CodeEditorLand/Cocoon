/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Value/ReverseRegistry.ts: ReverseRegistry.
 *
 * @module Protocol/Reverse/Core/Registry/Value/ReverseRegistry
 */

import { ReverseRoutes } from "../../../../Generated/ReverseRoutes.js";

import ReverseNotifications from "../../../Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../Route/Value/ReverseRequests.js";

import CreateGeneratedRoutes from "../../Dispatch/Function/CreateGeneratedRoutes.js";

import CreateReverseRegistry from "../Function/CreateReverseRegistry.js";

/** Runtime reverse dispatch tables derived from generated rows, generated adapters and hand handlers. */

export default CreateReverseRegistry(
	ReverseRoutes,

	CreateGeneratedRoutes("Notification"),

	CreateGeneratedRoutes("Request"),

	ReverseNotifications,

	ReverseRequests,
);
