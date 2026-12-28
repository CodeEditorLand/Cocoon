/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/NewWebviewHandle.ts: NewWebviewHandle.
 *
 * @module Protocol/Reverse/Webview/Function/NewWebviewHandle
 */

/** Generates a fresh webview panel handle for legacy restore payloads. */

import { MintUUID } from "@codeeditorland/common/Target/Function/Identity.js";

export default (): string => MintUUID();
