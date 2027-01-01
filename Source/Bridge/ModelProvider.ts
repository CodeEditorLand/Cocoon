/**
 * # Cocoon/Source/Bridge/ModelProvider.ts: the out-of-box model-endpoint provider contract
 *
 * @module Bridge/ModelProvider
 *
 * ## Contract
 *
 * - `CreateModelEndpointProvider(Call, TextPart, ChangeSink?)`: the typed
 *   provider contract over the Land `languageModelEndpoint` host channel
 *   (`languageModelEndpoint:describe` -> `LanguageModelEndpointDescription`,
 *   `languageModelEndpoint:complete` -> `LanguageModelEndpointAnswer`). It
 *   returns the stock `LanguageModelChatProvider` callbacks
 *   (`provideLanguageModelChatInformation`, `provideLanguageModelChatResponse`,
 *   `provideTokenCount`, `onDidChangeLanguageModelChatInformation`) without
 *   importing `vscode`: the first-party provider (a built-in extension calling
 *   `vscode.lm.registerLanguageModelChatProvider(Vendor, Provider)` or a Cocoon
 *   host bridge) supplies `TextPart` (for example
 *   `new vscode.LanguageModelTextPart(Value)`) and the wire caller; the stock
 *   workbench provider registry stays the semantic owner.
 * - `CreateModelEndpointCall(Invoke)`: the typed wire caller for the two
 *   `languageModelEndpoint:*` channels over the caller's host invoke seam
 *   (Tauri `MountainIPCInvoke`, the `__LAND_HOST__` bridge or the
 *   Node/WebSocket tier).
 * - `Vendor`: the vendor identifier the provider registers under (`land`),
 *   matching `Common::Contract::Chat::ModelEndpoint::Endpoint::Vendor`.
 * - `MapMessages(Messages)`: maps the stock `LanguageModelChatRequestMessage`
 *   list (role `LanguageModelChatMessageRole` numbers 1 User / 2 Assistant, or
 *   the role words) to the wire `{ role, content }` messages; refuses an
 *   unknown role and a non-text content.
 * - `MUST` keep the honest unavailable state: an unconfigured endpoint (no
 *   `LandModelEndpointURL`/`LandModelEndpointModel` in the host environment)
 *   describes zero models and refuses a completion with the typed reason.
 * - `MUST NOT` own chat UI, session state or model execution: the stock
 *   workbench provider registry and the Mountain `LanguageModelEndpoint` host
 *   owner own them.
 *
 * ## Limits
 *
 * - No first-party built-in extension ships in this pass: the built-in
 *   manifest enumeration (`Rest` `Extension/Manifest`, Maintain product) has no
 *   Land-owned extension row; the provider registration is the recorded
 *   follow-up.
 * - The model row carries the typed `capabilities` row (`imageInput: false`,
 *   `toolCalling: false`); pricing and `configurationSchema` are absent (the
 *   endpoint contract has no billing metadata or per-provider configuration
 *   schema) and left unset on the stock row.
 * - Non-streaming: one text response part is reported per completion; tool
 *   call round trips, embeddings and multimodal parts are recorded follow-ups.
 * - `onDidChangeLanguageModelChatInformation` is wired through the optional
 *   `ChangeSink` (a listener registrar the extension host owns) and fires on
 *   each successful `describe`; the host channel has no push event yet.
 * - The route-selected transport tier (Tauri IPC vs bridge vs Node/WebSocket)
 *   is the caller's `Invoke`; per-variant capability rows are follow-ups.
 *
 * The implementation lives in
 * `Bridge/ModelProvider/Function/CreateModelEndpointProvider.ts`; this module
 * is the barrel and bundle entry re-exporting it.
 */

export { default as CreateModelEndpointProvider } from "./ModelProvider/Function/CreateModelEndpointProvider.js";

export type {
	LanguageModelEndpointAnswer,
	LanguageModelEndpointCall,
	LanguageModelEndpointCapabilities,
	LanguageModelEndpointDescription,
	LanguageModelEndpointMessage,
	LanguageModelEndpointModel,
	LanguageModelEndpointPricing,
	LanguageModelEndpointRequest,
	LanguageModelEndpointRole,
	LanguageModelEndpointUsage,
	StockResponseOptions,
	StockResponseProgress,
	StockToken,
} from "./ModelProvider/Function/CreateModelEndpointProvider.js";

export {
	Vendor as ModelEndpointVendor,
	CreateModelEndpointChangeEvent,
	MapMessages,
	NormalizeRole,
} from "./ModelProvider/Function/CreateModelEndpointProvider.js";

export { default as CreateModelEndpointCall } from "./ModelProvider/Function/CreateModelEndpointCall.js";

export type { ModelEndpointInvoke } from "./ModelProvider/Function/CreateModelEndpointCall.js";

export {
	CompleteCommand as ModelEndpointCompleteCommand,
	DescribeCommand as ModelEndpointDescribeCommand,
} from "./ModelProvider/Function/CreateModelEndpointCall.js";
