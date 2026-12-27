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
		Key: "$acceptActiveTerminalChanged",

		Kind: "Notification",

		Shape: "ExtHostTerminalService",

		Proxy: "$acceptActiveTerminalChanged",

		Family: "TerminalService",

		HandlerId: "Reverse.ts#$acceptActiveTerminalChanged",

		Source: "HandTable:RetainedTerminalNotification",
	},

	{
		Key: "$acceptTerminalShellType",

		Kind: "Notification",

		Shape: "ExtHostTerminalService",

		Proxy: "$acceptTerminalShellType",

		Family: "TerminalService",

		HandlerId: "Reverse.ts#$acceptTerminalShellType",

		Source: "HandTable:RetainedTerminalNotification",
	},

	{
		Key: "$acceptTerminalTitleChange",

		Kind: "Notification",

		Shape: "ExtHostTerminalService",

		Proxy: "$acceptTerminalTitleChange",

		Family: "TerminalService",

		HandlerId: "Reverse.ts#$acceptTerminalTitleChange",

		Source: "HandTable:RetainedTerminalNotification",
	},

	{
		Key: "ExtHostDebug$sendDAPRequest",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$sendDAMessage",

		Family: "DebugService",

		HandlerId: "Reverse.ts#ExtHostDebug$sendDAPRequest",

		Source: "HandTable:RetainedDebugRequestKind",
	},

	{
		Key: "ExtHostDebugService$provideDebugAdapter",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$provideDebugAdapter",

		Family: "DebugService",

		HandlerId: "Reverse.ts#ExtHostDebugService$provideDebugAdapter",

		Source: "HandTable:RetainedDebugRequest",
	},

	{
		Key: "ExtHostDebugService$provideDebugConfigurations",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$provideDebugConfigurations",

		Family: "DebugService",

		HandlerId:
			"Reverse.ts#ExtHostDebugService$provideDebugConfigurations",

		Source: "HandTable:RetainedDebugRequest",
	},

	{
		Key: "ExtHostDebugService$resolveDebugConfiguration",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$resolveDebugConfiguration",

		Family: "DebugService",

		HandlerId: "Reverse.ts#ExtHostDebugService$resolveDebugConfiguration",

		Source: "HandTable:RetainedDebugRequest",
	},

	{
		Key: "ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$resolveDebugConfigurationWithSubstitutedVariables",

		Family: "DebugService",

		HandlerId:
			"Reverse.ts#ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

		Source: "HandTable:RetainedDebugRequest",
	},

	{
		Key: "ExtHostDebugService$startDASession",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$startDASession",

		Family: "DebugService",

		HandlerId: "Reverse.ts#ExtHostDebugService$startDASession",

		Source: "HandTable:RetainedDebugRequest",
	},

	{
		Key: "ExtHostDebugService$stopDASession",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$stopDASession",

		Family: "DebugService",

		HandlerId: "Reverse.ts#ExtHostDebugService$stopDASession",

		Source: "HandTable:RetainedDebugRequest",
	},

	{
		Key: "ExtHostDebugService$substituteVariables",

		Kind: "Request",

		Shape: "ExtHostDebugService",

		Proxy: "$substituteVariables",

		Family: "DebugService",

		HandlerId: "Reverse.ts#ExtHostDebugService$substituteVariables",

		Source: "HandTable:RetainedDebugRequest",
	},
];

export default RetainedRoutes;
