/**
 * # Cocoon/Source/Protocol/Reverse/Core/Registry/Value/RetainedRoutes.ts: RetainedRoutes.
 *
 * @module Protocol/Reverse/Core/Registry/Value/RetainedRoutes
 *
 * ## Contract
 *
 * - Rows for live Mountain reverse wires that the checked-in generated
 *   `ReverseRoutes` manifest no longer carries or classifies with the wrong
 *   kind. Mountain still sends each wire and the hand tables already implement
 *   its handler:
 *   - terminal notifications `$acceptActiveTerminalChanged`,
 *     `$acceptTerminalShellType`, `$acceptTerminalTitleChange`
 *     (`Mountain/.../Terminal/TerminalRouter.rs` notifies Cocoon with the bare
 *     wire names);
 *   - debug requests `ExtHostDebugService$resolveDebugConfiguration`,
 *     `ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables`,
 *     `ExtHostDebugService$provideDebugConfigurations`,
 *     `ExtHostDebugService$provideDebugAdapter`,
 *     `ExtHostDebugService$startDASession`,
 *     `ExtHostDebugService$stopDASession` and
 *     `ExtHostDebugService$substituteVariables`
 *     (`Mountain/.../DebugProvider` builds them from
 *     `Target::Enum::ExtHostDebugService.GetTargetPrefix()`);
 *   - `ExtHostDebug$sendDAPRequest` as a Request: the legacy fallback in
 *     `DebugProvider/SendCommand.rs` sends it through `SendDebugRequest`
 *     (`SendRequestToSideCar`), and the hand route in `ReverseRequests.ts` is
 *     a Request. The generated manifest currently marks it Notification.
 * - `ReverseRegistry` overlays these rows by `Key` over `ReverseRoutes`
 *   (retained wins), so the default runtime dispatch tables stay in parity
 *   with the live hand tables while `CreateReverseRegistry` itself remains
 *   gated by the rows it is given.
 * - MUST be deleted once `Maintain Codegen Reverse` emits these rows from
 *   `ReversePolicy`/the Mountain sender scan; do not add a row without a live
 *   hand handler and Mountain sender.
 */

import type { ReverseRouteRow } from "../../../../Generated/ReverseRoutes.js";

const RetainedRoutes: readonly ReverseRouteRow[] = [
	{

		Family: "TerminalService",

		HandlerID: "Reverse.ts#$acceptActiveTerminalChanged",

		Key: "$acceptActiveTerminalChanged",

		Kind: "Notification",

		Proxy: "$acceptActiveTerminalChanged",

		Shape: "ExtHostTerminalService",

		Source: "HandTable:RetainedTerminalNotification",
	},

	{

		Family: "TerminalService",

		HandlerID: "Reverse.ts#$acceptTerminalShellType",

		Key: "$acceptTerminalShellType",

		Kind: "Notification",

		Proxy: "$acceptTerminalShellType",

		Shape: "ExtHostTerminalService",

		Source: "HandTable:RetainedTerminalNotification",
	},

	{

		Family: "TerminalService",

		HandlerID: "Reverse.ts#$acceptTerminalTitleChange",

		Key: "$acceptTerminalTitleChange",

		Kind: "Notification",

		Proxy: "$acceptTerminalTitleChange",

		Shape: "ExtHostTerminalService",

		Source: "HandTable:RetainedTerminalNotification",
	},

	{

		Family: "DebugService",

		HandlerID: "Reverse.ts#ExtHostDebug$sendDAPRequest",

		Key: "ExtHostDebug$sendDAPRequest",

		Kind: "Request",

		Proxy: "$sendDAMessage",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequestKind",
	},

	{

		Family: "DebugService",

		HandlerID: "Reverse.ts#ExtHostDebugService$provideDebugAdapter",

		Key: "ExtHostDebugService$provideDebugAdapter",

		Kind: "Request",

		Proxy: "$provideDebugAdapter",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequest",
	},

	{

		Family: "DebugService",

		HandlerID: "Reverse.ts#ExtHostDebugService$provideDebugConfigurations",

		Key: "ExtHostDebugService$provideDebugConfigurations",

		Kind: "Request",

		Proxy: "$provideDebugConfigurations",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequest",
	},

	{

		Family: "DebugService",

		HandlerID: "Reverse.ts#ExtHostDebugService$resolveDebugConfiguration",

		Key: "ExtHostDebugService$resolveDebugConfiguration",

		Kind: "Request",

		Proxy: "$resolveDebugConfiguration",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequest",
	},

	{

		Family: "DebugService",

		HandlerID:
			"Reverse.ts#ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

		Key: "ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

		Kind: "Request",

		Proxy: "$resolveDebugConfigurationWithSubstitutedVariables",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequest",
	},

	{

		Family: "DebugService",

		HandlerID: "Reverse.ts#ExtHostDebugService$startDASession",

		Key: "ExtHostDebugService$startDASession",

		Kind: "Request",

		Proxy: "$startDASession",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequest",
	},

	{

		Family: "DebugService",

		HandlerID: "Reverse.ts#ExtHostDebugService$stopDASession",

		Key: "ExtHostDebugService$stopDASession",

		Kind: "Request",

		Proxy: "$stopDASession",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequest",
	},

	{

		Family: "DebugService",

		HandlerID: "Reverse.ts#ExtHostDebugService$substituteVariables",

		Key: "ExtHostDebugService$substituteVariables",

		Kind: "Request",

		Proxy: "$substituteVariables",

		Shape: "ExtHostDebugService",

		Source: "HandTable:RetainedDebugRequest",
	},
];

export default RetainedRoutes;
