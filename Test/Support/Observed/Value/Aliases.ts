/**
 * # Cocoon/Test/Support/Observed/Value/Aliases.ts: proxy identifier aliases from VS Code `extHost.protocol.ts`.
 *
 * @module Test/Support/Observed/Value/Aliases
 */

/**
 * Proxy identifier aliases from VS Code `extHost.protocol.ts`: the identifier
 * name differs from the shape name (`MainThreadLanguageModelTools:
 * createProxyIdentifier("MainThreadChatSkills")`).
 */
export default {

	MainThreadChatSkills: "MainThreadLanguageModelToolsShape",
} as Readonly<Record<string, string>>;
