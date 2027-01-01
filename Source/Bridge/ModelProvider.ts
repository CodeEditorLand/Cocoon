/**
 * # Cocoon/Source/Bridge/ModelProvider.ts: the out-of-box model-endpoint provider contract
 *
 * @module Bridge/ModelProvider
 *
 * ## Contract
 *
 * - `CreateModelEndpointProvider(Call, TextPart)`: the typed provider contract
 *   over the Land `languageModelEndpoint` host channel
 *   (`languageModelEndpoint:describe` -> `LanguageModelEndpointDescription`,
 *   `languageModelEndpoint:complete` -> `LanguageModelEndpointAnswer`). It
 *   returns the stock `LanguageModelChatProvider` callbacks
 *   (`provideLanguageModelChatInformation`, `provideLanguageModelChatResponse`,
 *   `provideTokenCount`) without importing `vscode`: the first-party provider
 *   (a built-in extension calling
 *   `vscode.lm.registerLanguageModelChatProvider(Vendor, Provider)` or a Cocoon
 *   host bridge) supplies `TextPart` (for example
 *   `new vscode.LanguageModelTextPart(Value)`) and the wire caller; the stock
 *   workbench provider registry stays the semantic owner.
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
 * - The extra `LanguageModelChatInformation` fields (`capabilities`, pricing,
 *   `configurationSchema`) are absent: the endpoint describes id, name,
 *   family, version, tooltip and token bounds only.
 * - Non-streaming: one text response part is reported per completion.
 *
 * The implementation lives in
 * `Bridge/ModelProvider/Function/CreateModelEndpointProvider.ts`; this module
 * is the barrel and bundle entry re-exporting it.
 */

export { default as CreateModelEndpointProvider } from "./ModelProvider/Function/CreateModelEndpointProvider.js";
