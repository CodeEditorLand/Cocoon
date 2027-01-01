/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Value/ReverseHandlerRows.ts: ReverseHandlerRows.
 *
 * @module Protocol/Reverse/Core/Registry/Value/ReverseHandlerRows
 *
 * ## Contract
 *
 * - Builds the descriptor-bound handler rows for the checked-in notification and
 *   request hand tables through `CreateReverseHandlerRows`; no key list is
 *   repeated here and every row carries its generated descriptor.
 *
 * ## Limits
 *
 * - Projection only; dispatch uses `ReverseRegistry`.
 */

import CreateReverseHandlerRows from "../Function/CreateReverseHandlerRows.js";

import ReverseNotifications from "../../../Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../Route/Value/ReverseRequests.js";

export const ReverseNotificationHandlers = CreateReverseHandlerRows(
	"Notification",

	ReverseNotifications,
);

export const ReverseRequestHandlers = CreateReverseHandlerRows(
	"Request",

	ReverseRequests,
);
