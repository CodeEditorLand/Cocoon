/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Port/Value/ProtocolEnvironment.ts: VS Code MessagePort environment keys.
 *
 * @module Bootstrap/Cocoon/Port/Value/ProtocolEnvironment
 */

/** VS Code MessagePort environment keys shared by the Worker/Stdio sources. */
export default {

	Enabled: "1",

	WillSendMessagePort: "VSCODE_WILL_SEND_MESSAGE_PORT",
} as const;
