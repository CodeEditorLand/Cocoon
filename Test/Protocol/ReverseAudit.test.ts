/**
 * # Cocoon/Test/Protocol/ReverseAudit.test.ts: static reverse bridge audit.
 *
 * @module Test/Protocol/ReverseAudit
 *
 * ## Contract
 *
 * - `collects reverse tables, workbench callers and Mountain senders`: imports
 *   `ReverseNotifications` / `ReverseRequests` for their live keys and proxy
 *   targets (including dynamic families), imports the authored policy tables
 *   (`LegacyAliasGroups`, `IntentionalUnmappedSenders`, `TierChannelPrefixes`,
 *   `DynamicProxyTargets`, `WorkbenchOnlyReasons`, `WorkbenchOnlyFileMethods`,
 *   `WorkbenchOnlyCallbacks`, `DynamicSenderReasons`) from
 *   `Source/Protocol/Generated/ReversePolicy.ts`, scans the compiled Rest
 *   workbench
 *   `mainThread*.js` callers for `_proxy.$<method>` / `proxy.$<method>` /
 *   `this._actual.$<method>` calls, and scans Mountain's Rust source for
 *   `SendNotificationToSideCar` /
 *   `SendRequestToSideCar` / Vine `SendRequest`/`SendNotification` calls,
 *   `ProxyCocoon`, the `SendCocoonNotification` / `SendDocumentMetadata`
 *   helpers, the language-feature `Forward::Request_Method` /
 *   `Forward::Request_Method_With_Handle` / `Hierarchy::Request` /
 *   `Resolve::Fn` literals, the `FallbackMethod` / `InvokeProviderMethod` /
 *   Prepare / language-feature routing literal tables, Bridge's `fs.*` routes
 *   and the `$treeView:*` literals.
 * - `classifies every evidence method`: each reverse key, compiled workbench
 *   caller and Mountain sender is `Mapped`, `LegacyAlias` or
 *   `Allowlisted(reason)`; an unclassified method fails the audit with the
 *   method and its source. Reverse keys are legacy aliases when listed in
 *   `LegacyAliasGroups`, otherwise mapped. Workbench callers are mapped when a
 *   reverse route targets the method, otherwise the method must be listed in
 *   `WorkbenchOnlyCallbacks` for that exact file, or listed for that exact
 *   file in `WorkbenchOnlyFileMethods`, or the calling `mainThread*.js` file
 *   must have an explicit workbench-only reason (`WorkbenchOnlyReasons`,
 *   intentionally empty: every remaining family is narrowed per method).
 *   Mountain senders
 *   are mapped/legacy when they are reverse keys, otherwise they must be in
 *   `IntentionalUnmappedSenders` or match a `TierChannelPrefixes` channel.
 * - `audit tables stay aligned with Reverse.ts`: every legacy-alias entry must
 *   exist in the reverse tables, every function-valued route `Proxy` must be
 *   one of the two webview selectors, and every dynamic sender file must be
 *   listed in `DynamicSenderReasons`.
 * - `authentication, MCP, notebook and language-model callers stay classified`: `mainThreadMcp.js` is fully mapped, and
 *   the auth/MCP, notebook, chat and language-model reverse helpers are listed
 *   as dynamic senders.
 * - `extension test-runner, window-state, inset and tab routes stay
 *   classified`: the compiled `ExtensionHostProxy` (`this._actual.$*`) calls in
 *   `mainThreadExtensionService.js` are scanned: `$extensionTestsExecute`,
 *   `$test_latency`, `$test_up` and `$test_down` are mapped request routes;
 *   `$onDidChangeWindowFocus` / `$onDidChangeWindowActive` are mapped
 *   notification routes; the `ExtHostEditorInsets$*` / `editorInsets.*`
 *   callbacks and the bare `$acceptTabOperation` / `$acceptTabGroupUpdate` /
 *   `$acceptEditorTabModel` aliases are mapped notification routes;
 *   `$resolveAuthority`, `$getCanonicalURI`, `$startExtensionHost`,
 *   `$setRemoteEnvironment` and `$updateRemoteConnectionData` stay
 *   workbench-only callbacks with explicit reasons. Sky's `InstallChatAgents`
 *   bridge adds six `ExtHostChatAgents2` chat-agent routes (requests
 *   `$invokeAgent`, `$provideChatSummary`, `$provideChatTitle`,
 *   `$provideFollowups`; notifications `$setRequestTools`,
 *   `$setYieldRequested`), so the live tables hold 690 distinct reverse keys.
 * - `workbench callbacks stay classified`: the per-method
 *   `WorkbenchOnlyCallbacks` entries are live (the method is still called and
 *   still unmapped), and every `WorkbenchOnlyReasons` file still has an
 *   unmapped caller. Stale file reasons for fully mapped callers
 *   (Power/Logger/SCM/Testing/Comments/Notebook/LanguageFeatures/Output/
 *   StatusBar/Webviews/Task/Share, and the other files whose callers all now
 *   have reverse routes) are gone; `mainThreadWorkspace.js` and
 *   `mainThreadCommentThreadsView.js` are narrowed to exact methods (the
 *   window and editor-tab callers are now mapped by the window/tab routes).
 * - `per-method allowlist tightening`: the 15 remaining file-scoped intentional
 *   families (BrowserTunnelProxy, ChatAgents2, ChatArtifactIntegrations,
 *   ChatCodeMapper, ChatContext, ChatDebug, ChatOutputRenderer, ChatSessions,
 *   Commands, DebugService, Interactive, ManagedSockets, MeteredConnection,
 *   Speech, Timeline) are narrowed in `WorkbenchOnlyFileMethods`: each entry
 *   pins the exact compiled file and the exact still-unmapped methods. Every
 *   listed method is live (called by that file and still unmapped), and a new
 *   unmapped method in one of those files fails until it is mapped or listed.
 *   `WorkbenchOnlyReasons` holds no entries; the allowlist is pinned at 15
 *   files and 71 methods (the six mapped `mainThreadChatAgents2.js` methods
 *   leave that file's list at nine).
 * - `routing and reply fixes add no route keys`: the live tables still
 *   hold 690 distinct reverse keys and the allowlist stays at 15 files / 71
 *   methods; the `WindowUI`/Sky `env.openExternal` routing, `showTextDocument`
 *   round-trip, numeric message-action handles and debug breakpoint removal
 *   reuse existing routes.
 * - `protocol facts coverage stays closed`: streams the Rest protocol facts
 *   (`Element/Rest/Generated/Fact/proxies.json` and `schemas.json`) for every
 *   `ExtHost*Shape` method in `extHost.protocol.ts` and requires each one to
 *   be a reverse `Shape`/`Proxy` target (resolving
 *   `ProtocolShapeAliases` when the schema interface name differs from the
 *   runtime `ExtHostContext` key), a `WorkbenchOnlyFileMethods` /
 *   `WorkbenchOnlyCallbacks` entry, or an explicit `UnmappedProtocolMethods`
 *   entry. `UnmappedProtocolMethods` stays at 3 justified entries and
 *   `ProtocolShapeAliases` at 1 alias; the live tables stay at 690 distinct
 *   keys and the workbench allowlist at 15 files / 71 methods.
 * - `workbench proxy calls stay shape-aligned`: every `_proxy.$method` call
 *   in a compiled `mainThread*.js` that names an `ExtHostContext` proxy shape
 *   resolves through a reverse route whose `Shape`/`Proxy` pair matches that
 *   shape, or through `WorkbenchOnlyCallbacks` / `WorkbenchOnlyFileMethods` /
 *   `UnmappedProtocolMethods`; a route with the same proxy method on a
 *   different ExtHost shape does not hide the call.
 * - `notebook ModelChange revival adds no route keys`: the live tables
 *   still hold 690 distinct reverse keys and the allowlist stays at 15 files /
 *   71 methods; the `ExtHostNotebookDocuments$acceptModelChanged` override
 *   reuses the existing route key and `MainThreadNotebooks.rs` stays a
 *   dynamic sender.
 * - `MUST` stay deterministic and static: reads the checked-in compiled Rest
 *   output, the Rest protocol facts and Rust source with `fs`; it does not
 *   build, run a server, issue RPC or execute an extension host. The reverse
 *   tables are imported only for their keys, shapes and proxy targets.
 *
 * ## Limits
 *
 * - The Rust scan is a comment-stripping, balanced-parenthesis extractor, not
 *   a Rust parser. A method name produced through a non-literal expression is
 *   recorded as a dynamic sender and its file must be allowlisted in
 *   `DynamicSenderReasons`; the concrete methods of the listed helpers are
 *   extracted from their call sites.
 * - The workbench scan covers the proxy spellings used by the compiled Rest
 *   `mainThread*.js` files (`_proxy.$...`, `proxy.$...` and `this._actual.$...`
 *   in `ExtensionHostProxy`); a future different proxy binding would not be
 *   seen.
 * - The protocol-facts scan is a line-oriented reader of the pretty-printed
 *   `schemas.json`, not a full JSON parser: it assumes each interface entry
 *   carries `"ID"`, `"Kind"`, `"Name"`, `"Members"` and `"Holes"` on their own
 *   lines, the same assumptions `Derive::Reverse::Protocol` relies on for the
 *   fact rows. It compares declared methods and reverse targets, not handler
 *   behaviour.
 * - `WorkbenchOnlyReasons` is the legacy file-scoped allowlist and is empty;
 *   `WorkbenchOnlyCallbacks` (method -> exact files) and
 *   `WorkbenchOnlyFileMethods` (exact file -> exact methods) narrow every
 *   remaining family to per-method entries. Adding an unmapped caller in a
 *   new file, or a new unmapped method in a listed file, fails until the
 *   method is mapped or added to one of the two per-method tables.
 * - Allowlisted entries are intentional divergence (legacy names without a
 *   vanilla ext-host method, Wind Node-tier channels, workbench-only
 *   callbacks, raw `extensionHostMessage` frames). A real Mountain sender gap
 *   must be mapped in Reverse.ts or reported, not added to the allowlist.
 */

import fs from "node:fs";

import * as readline from "node:readline";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
	ReverseNotifications,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import {
	DynamicProxyTargets,
	DynamicSenderReasons,
	DynamicShapeTargets,
	IntentionalUnmappedSenders,
	LegacyAliasGroups,
	ProtocolShapeAliases,
	TierChannelPrefixes,
	UnmappedProtocolMethods,
	WorkbenchOnlyCallbacks,
	WorkbenchOnlyFileMethods,
	WorkbenchOnlyReasons,
} from "../../Source/Protocol/Generated/ReversePolicy.js";

/** Flattens the shared legacy-alias groups into method -> reason. */
function BuildLegacyAliasReasons(): Map<string, string> {

	const Reasons = new Map<string, string>();

	for (const Group of LegacyAliasGroups) {
		for (const Method of Group.Methods) {
			if (Reasons.has(Method)) {
				throw new Error(`duplicate legacy alias entry: ${Method}`);
			}

			Reasons.set(Method, Group.Reason);
		}
	}

	return Reasons;
}

const LegacyAliasReasons = BuildLegacyAliasReasons();

const Here = path.dirname(fileURLToPath(import.meta.url));

const Cocoon = path.resolve(Here, "../..");

const Workspace = path.resolve(Cocoon, "../..");

const RestAPI = path.join(
	Workspace,

	"Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api",
);

const MountainSource = path.join(
	Workspace,

	"Element/Mountain/Configuration/Source",
);

const MainThreadDirs = [
	path.join(RestAPI, "browser"),

	path.join(RestAPI, "common"),
];

/** Shape of one imported reverse route (only the audited fields). */
interface AuditedRoute {

	readonly Kind?: string;

	readonly Proxy?: unknown;

	readonly Shape?: unknown;
}

/** One `mainThread*.js` call of an ext-host proxy method. */
interface CallerEvidence {

	readonly Files: string[];

	readonly Method: string;
}

/** One Rust send call whose method expression is not a static literal. */
interface DynamicSender {

	readonly Expression: string;

	readonly File: string;
}

/** One parsed Rust call. */
interface RustCall {

	readonly Args: string[];

	readonly Index: number;

	readonly Name: string;
}

/** One method resolved from a Rust expression. */
interface ResolvedMethod {

	readonly Kind: "Dynamic" | "Method";

	readonly Value: string;
}

/** Escapes one literal for use in a regular expression. */
function EscapeRegex(Text: string): string {

	return Text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Reads all files under `Dir` whose basename matches `Predicate`. */
function WalkFiles(
	Dir: string,

	Predicate: (Name: string) => boolean,
): string[] {

	const Out: string[] = [];

	for (const Entry of fs.readdirSync(Dir, { withFileTypes: true })) {
		const Full = path.join(Dir, Entry.name);

		if (Entry.isDirectory()) {
			Out.push(...WalkFiles(Full, Predicate));
		} else if (Entry.isFile() && Predicate(Entry.name)) {
			Out.push(Full);
		}
	}

	return Out.sort();
}

/** Removes Rust line and block comments without touching string literals. */
function StripRustComments(Text: string): string {

	let Out = "";

	let Cursor = 0;

	let InString = false;

	let InBlock = false;

	let InLine = false;

	while (Cursor < Text.length) {
		const Char = Text[Cursor]!;

		const Next = Cursor + 1 < Text.length ? Text[Cursor + 1]! : "\0";

		if (InLine) {
			if (Char === "\n") {
				InLine = false;

				Out += Char;
			}

			Cursor++;

			continue;
		}

		if (InBlock) {
			if (Char === "*" && Next === "/") {
				InBlock = false;

				Cursor += 2;

				continue;
			}

			Cursor++;

			continue;
		}

		if (InString) {
			Out += Char;

			if (Char === "\\") {
				if (Cursor + 1 < Text.length) {
					Out += Text[Cursor + 1]!;

					Cursor += 2;

					continue;
				}
			} else if (Char === '"') {
				InString = false;
			}

			Cursor++;

			continue;
		}

		if (Char === "/" && Next === "/") {
			InLine = true;

			Cursor += 2;

			continue;
		}

		if (Char === "/" && Next === "*") {
			InBlock = true;

			Cursor += 2;

			continue;
		}

		if (Char === '"') {
			InString = true;

			Out += Char;

			Cursor++;

			continue;
		}

		Out += Char;

		Cursor++;
	}

	return Out;
}

/** Finds calls matching `Pattern` and splits their top-level arguments. */
function FindCalls(Text: string, Pattern: RegExp): RustCall[] {

	const Flags = Pattern.flags.includes("g")

		? Pattern.flags
		: `${Pattern.flags}g`;

	const Regex = new RegExp(Pattern.source, Flags);

	const Calls: RustCall[] = [];

	for (const Match of Text.matchAll(Regex)) {
		const Index = Match.index ?? 0;

		if (/fn\s+$/.test(Text.slice(Math.max(0, Index - 8), Index))) continue;

		const Open = Text.indexOf("(", Index + Match[0].length - 1);

		if (Open < 0) continue;

		let Depth = 0;

		let InString = false;

		let ArgStart = Open + 1;

		const Args: string[] = [];

		for (let Cursor = Open; Cursor < Text.length; Cursor++) {
			const Char = Text[Cursor]!;

			if (InString) {
				if (Char === "\\") {
					Cursor++;

					continue;
				}

				if (Char === '"') InString = false;

				continue;
			}

			if (Char === '"') {
				InString = true;

				continue;
			}

			if (Char === "(" || Char === "[" || Char === "{") {
				Depth++;

				if (Depth === 1 && Char === "(") ArgStart = Cursor + 1;

				continue;
			}

			if (Char === ")" || Char === "]" || Char === "}") {
				Depth--;

				if (Depth === 0 && Char === ")") {
					Args.push(Text.slice(ArgStart, Cursor));

					break;
				}

				continue;
			}

			if (Char === "," && Depth === 1) {
				Args.push(Text.slice(ArgStart, Cursor));

				ArgStart = Cursor + 1;
			}
		}

		Calls.push({
			Args,

			Index,

			Name: Match[0].replace(/\s*\($/, ""),
		});
	}

	return Calls;
}

/** Finds the last `let <Variable> = <rhs>;` before `Before`. */
function PrecedingAssignment(
	Text: string,

	Variable: string,

	Before: number,
): { Index: number; RHS: string } | undefined {

	const Pattern = new RegExp(
		`let\\s+${EscapeRegex(Variable)}\\s*(?::[^=]+)?=\\s*([\\s\\S]*?);`,

		"g",
	);

	let Found: { Index: number; RHS: string } | undefined;

	for (const Match of Text.matchAll(Pattern)) {
		const Index = Match.index ?? 0;

		if (Index >= Before) break;

		Found = { Index, RHS: Match[1]!.trim() };
	}

	return Found;
}

/** Resolves a `Target::Enum::<Variant>` prefix expression. */
function ResolvePrefix(
	Expr: string,

	Text: string,

	Before: number,
): string | undefined {

	const EnumMatch = /(?:Target|IPCTarget)::Enum::([A-Za-z0-9_]+)/.exec(Expr);

	if (EnumMatch) return EnumMatch[1];

	const Identifier = /^([A-Za-z_][A-Za-z0-9_]*)$/.exec(Expr.trim());

	if (Identifier) {
		const Assignment = PrecedingAssignment(
			Text,

			Identifier[1]!,

			Before,
		);

		if (Assignment) {
			const Prefix = /(?:Target|IPCTarget)::Enum::([A-Za-z0-9_]+)/.exec(
				Assignment.RHS,
			);

			if (Prefix) return Prefix[1];
		}
	}

	return undefined;
}

/** Resolves one `format!("...", ...)` method expression. */
function ResolveFormat(
	Expr: string,

	Text: string,

	Before: number,
): string | undefined {

	const Call = FindCalls(Expr, /format!/)[0];

	if (!Call || Call.Args.length < 1) return undefined;

	const TemplateMatch = /^"([^"]*)"$/.exec(Call.Args[0]!.trim());

	if (!TemplateMatch) return undefined;

	let Out = TemplateMatch[1]!;

	for (const Arg of Call.Args.slice(1)) {
		if (!Out.includes("{}")) break;

		const Prefix = ResolvePrefix(Arg, Text, Before);

		if (!Prefix) return undefined;

		Out = Out.replace("{}", Prefix);
	}

	if (Out.includes("{}")) return undefined;

	return Out;
}

/** Resolves a direct string literal, `format!` or vocabulary constant. */
function ResolveDirect(
	Expr: string,

	Text: string,

	Before: number,
): ResolvedMethod {

	let Value = Expr.trim();

	Value = Value.replace(/^&/, "");

	Value = Value.replace(
		/\.(to_string|to_owned|clone|into)\(\)\s*$/,

		"",
	).trim();

	const Literal = /^"([^"]*)"$/.exec(Value);

	if (Literal) return { Kind: "Method", Value: Literal[1]! };

	if (Value.startsWith("format!")) {
		const Formatted = ResolveFormat(Value, Text, Before);

		return Formatted
			? { Kind: "Method", Value: Formatted }

			: { Kind: "Dynamic", Value };
	}

	if (
		Value.includes("Store::Foundation::Vocabulary::IPC::URL_Open_External")
	) {
		return { Kind: "Method", Value: "url:openExternal" };
	}

	return { Kind: "Dynamic", Value };
}

/** Resolves a method argument expression at a call position. */
function ResolveMethodExpr(
	Expr: string,

	Text: string,

	Before: number,
): ResolvedMethod {

	let Value = Expr.trim();

	Value = Value.replace(/^&/, "");

	Value = Value.replace(
		/\.(to_string|to_owned|clone|into)\(\)\s*$/,

		"",
	).trim();

	if (
		Value.startsWith('"') ||
		Value.startsWith("format!") ||
		Value.includes("Store::Foundation::Vocabulary")
	) {
		return ResolveDirect(Value, Text, Before);
	}

	const Identifier = /^([A-Za-z_][A-Za-z0-9_]*)$/.exec(Value);

	if (Identifier) {
		const Variable = Identifier[1]!;

		const Assignment = PrecedingAssignment(Text, Variable, Before);

		if (Assignment) {
			const RHS = Assignment.RHS;

			if (
				RHS.startsWith('"') ||
				RHS.startsWith("format!") ||
				RHS.includes("Store::Foundation::Vocabulary")
			) {
				return ResolveDirect(RHS, Text, Assignment.Index);
			}
		}

		return { Kind: "Dynamic", Value: Variable };
	}

	return { Kind: "Dynamic", Value };
}

/** Builds the reverse key/target sets from the imported tables. */
function CollectReverse(): {

	Keys: Set<string>;

	Notifications: Readonly<Record<string, AuditedRoute>>;

	Requests: Readonly<Record<string, AuditedRoute>>;

	Targets: Set<string>;
} {

	const Notifications = ReverseNotifications as Readonly<
		Record<string, AuditedRoute>
	>;

	const Requests = ReverseRequests as Readonly<Record<string, AuditedRoute>>;

	const Keys = new Set<string>([
		...Object.keys(Notifications),

		...Object.keys(Requests),
	]);

	const Targets = new Set<string>();

	for (const [Method, Route] of [
		...Object.entries(Notifications),

		...Object.entries(Requests),
	]) {
		if (typeof Route.Proxy === "string") {
			Targets.add(Route.Proxy);

			continue;
		}

		const Dynamic = DynamicProxyTargets[Method];

		if (Dynamic) {
			for (const Target of Dynamic) Targets.add(Target);
		}
	}

	return { Keys, Notifications, Requests, Targets };
}

/** Reverse `Shape|Proxy` pairs from the live tables, including dynamic selectors. */
function CollectRoutePairs(
	Notifications: Readonly<Record<string, AuditedRoute>>,

	Requests: Readonly<Record<string, AuditedRoute>>,
): Set<string> {

	const Pairs = new Set<string>();

	for (const [Key, Route] of [
		...Object.entries(Notifications),

		...Object.entries(Requests),
	]) {
		const Shapes =
			typeof Route.Shape === "string"
				? Route.Shape.split("|")

				: (DynamicShapeTargets[Key] ?? []);

		const Proxies =
			typeof Route.Proxy === "string"
				? Route.Proxy.split("|")

				: (DynamicProxyTargets[Key] ?? []);

		for (const Shape of Shapes) {
			for (const Proxy of Proxies) Pairs.add(`${Shape}|${Proxy}`);
		}
	}

	return Pairs;
}

/** Reads the Rest `proxies.json` and streams `schemas.json` interface methods. */
async function CollectExtHostProtocol(): Promise<{

	Proxies: Map<string, string>;

	Shapes: Map<string, Set<string>>;
}> {

	const Proxies = new Map<string, string>();

	const Raw = JSON.parse(
		fs.readFileSync(
			path.join(Workspace, "Element/Rest/Generated/Fact/proxies.json"),

			"utf8",
		),
	) as Array<{ ID?: string; Interface?: string }>;

	for (const Row of Raw) {
		if (
			typeof Row.ID === "string" &&
			Row.ID.startsWith("ExtHost") &&
			typeof Row.Interface === "string"
		) {
			Proxies.set(Row.Interface, Row.ID);
		}
	}

	const Shapes = new Map<string, Set<string>>();

	let Current: string | undefined;

	let Kind = "";

	let InMembers = false;

	const Reader = readline.createInterface({
		crlfDelay: Infinity,

		input: fs.createReadStream(
			path.join(Workspace, "Element/Rest/Generated/Fact/schemas.json"),

			"utf8",
		),
	});

	for await (const Line of Reader) {
		const Text = Line.trim();

		if (Text.startsWith('"ID":')) {
			Current =
				/^"ID": "vs\/workbench\/api\/common\/extHost\.protocol\.ts#([^"]+)"/.exec(
					Text,
				)?.[1];

			Kind = "";

			InMembers = false;

			continue;
		}

		if (!Current) continue;

		if (Text.startsWith('"Kind":')) {
			Kind = Text.split('"')[3] ?? "";

			continue;
		}

		if (Text.startsWith('"Name":') && Kind === "interface" && !InMembers) {
			const Name = Text.split('"')[3] ?? "";

			if (Name !== Current) {
				Current = undefined;

				continue;
			}

			if (!Name.startsWith("ExtHost")) {
				Current = undefined;

				continue;
			}

			Shapes.set(Name, new Set());

			continue;
		}

		if (Text.startsWith('"Members":')) {
			InMembers = true;

			continue;
		}

		if (InMembers) {
			if (Text.startsWith('"Holes":')) {
				InMembers = false;

				Current = undefined;

				Kind = "";

				continue;
			}

			const Value = /^"Name": "([^"]+)"/.exec(Text)?.[1];

			if (Value?.startsWith("$") && Current) {
				Shapes.get(Current)?.add(Value);
			}
		}
	}

	return { Proxies, Shapes };
}

/** Scans the compiled Rest `mainThread*.js` callers for proxy calls. */
function CollectWorkbenchCallers(): Map<string, string[]> {

	const Callers = new Map<string, Set<string>>();

	for (const Dir of MainThreadDirs) {
		for (const File of WalkFiles(
			Dir,

			(Name) => /^mainThread.*\.js$/.test(Name),
		)) {
			const Text = fs.readFileSync(File, "utf8");

			const Name = path.basename(File);

			for (const Match of Text.matchAll(
				/(?:_proxy|proxy|_actual)\.(\$[A-Za-z0-9_]+)/g,
			)) {
				const Method = Match[1]!;

				const FileSet = Callers.get(Method) ?? new Set<string>();

				FileSet.add(Name);

				Callers.set(Method, FileSet);
			}
		}
	}

	const Out = new Map<string, string[]>();

	for (const [Method, Files] of Callers) {
		Out.set(Method, [...Files].sort());
	}

	return Out;
}

/** Scans Mountain's Rust source for cocoon-main senders. */
function CollectMountainSenders(): {

	Dynamic: DynamicSender[];

	Methods: Map<string, string[]>;
} {

	const Methods = new Map<string, Set<string>>();

	const Dynamic: DynamicSender[] = [];

	const AddMethod = (Method: string, File: string): void => {
		if (!Method) return;

		const FileSet = Methods.get(Method) ?? new Set<string>();

		FileSet.add(File);

		Methods.set(Method, FileSet);
	};

	const AddDynamic = (File: string, Expression: string): void => {
		Dynamic.push({ Expression: Expression.trim(), File });
	};

	for (const File of WalkFiles(
		MountainSource,

		(Name) => Name.endsWith(".rs"),
	)) {
		const Relative = path
			.relative(MountainSource, File)
			.split(path.sep)
			.join("/");

		const Raw = fs.readFileSync(File, "utf8");

		const Text = StripRustComments(Raw);

		if (
			Relative.endsWith(
				"FeatureMethods/Dispatch/InvokeProvider/Dispatch/FallbackMethod.rs",
			) ||
			Relative.endsWith(
				"FeatureMethods/Dispatch/InvokeProviderMethod.rs",
			) ||
			Relative.endsWith(
				"FeatureMethods/Prepare/PrepareCallHierarchy.rs",
			) ||
			Relative.endsWith(
				"FeatureMethods/Prepare/PrepareTypeHierarchy.rs",
			) ||
			Relative.endsWith(
				"IPC/WindServiceHandlers/ExtensionManagement/LanguageFeatures/Routing/Route.rs",
			)
		) {
			for (const Match of Text.matchAll(
				/"(\$(?:provide|prepare|resolve)[A-Za-z0-9]+)"/g,
			)) {
				AddMethod(Match[1]!, Relative);
			}
		}

		if (
			!/(?:SendNotification|SendRequest|ProxyCocoon|SendCocoonNotification|SendDocumentMetadata|Request_Method|Hierarchy::Request|Resolve::Fn|DispatchSideCarRequest|FallbackMethod|"fs\.|"\$treeView:)/.test(
				Raw,
			)
		) {
			continue;
		}

		for (const Call of FindCalls(
			Text,

			/(?:SendNotificationToSideCar|SendRequestToSideCar|SendNotification::Fn|SendRequest::Fn|ProxyCocoon|SendRequest|SendNotification)\s*\(/,
		)) {
			const Name = Call.Name;

			if (Call.Args.length < 2) continue;

			if (Name === "ProxyCocoon") {
				if (Call.Args.length < 3) continue;

				const Prefix = ResolvePrefix(
					Call.Args[1]!,

					Text,

					Call.Index,
				);

				const Suffix = ResolveMethodExpr(
					Call.Args[2]!,

					Text,

					Call.Index,
				);

				if (Prefix && Suffix.Kind === "Method") {
					AddMethod(`${Prefix}$${Suffix.Value}`, Relative);
				} else {
					AddDynamic(Relative, `${Call.Args[1]!} | ${Call.Args[2]!}`);
				}

				continue;
			}

			const Resolved = ResolveMethodExpr(
				Call.Args[1]!,

				Text,

				Call.Index,
			);

			if (Resolved.Kind === "Method") {
				AddMethod(Resolved.Value, Relative);
			} else {
				AddDynamic(Relative, Resolved.Value);
			}
		}

		for (const Call of FindCalls(
			Text,

			/(?:SendCocoonNotification|SendDocumentMetadata|SendTerminalProviderRequest)\s*\(/,
		)) {
			if (Call.Args.length < 2) continue;

			const Resolved = ResolveMethodExpr(
				Call.Args[1]!,

				Text,

				Call.Index,
			);

			if (Resolved.Kind === "Method") {
				AddMethod(Resolved.Value, Relative);
			} else {
				AddDynamic(Relative, Resolved.Value);
			}
		}

		for (const Call of FindCalls(
			Text,

			/(?:Forward::Request_Method_With_Handle|Forward::Request_Method|Hierarchy::Request)\s*\(/,
		)) {
			if (Call.Args.length < 4) continue;

			const Resolved = ResolveMethodExpr(
				Call.Args[3]!,

				Text,

				Call.Index,
			);

			if (Resolved.Kind === "Method") {
				AddMethod(Resolved.Value, Relative);
			} else {
				AddDynamic(Relative, Resolved.Value);
			}
		}

		for (const Call of FindCalls(Text, /Resolve::Fn\s*\(/)) {
			if (Call.Args.length < 3) continue;

			const Resolved = ResolveMethodExpr(
				Call.Args[2]!,

				Text,

				Call.Index,
			);

			if (Resolved.Kind === "Method") {
				AddMethod(Resolved.Value, Relative);
			} else {
				AddDynamic(Relative, Resolved.Value);
			}
		}

		if (Relative === "Environment/FileSystemProvider/Bridge.rs") {
			for (const Match of Text.matchAll(/"fs\.[a-z][A-Za-z0-9]*"/g)) {
				AddMethod(Match[0].slice(1, -1), Relative);
			}
		}

		for (const Match of Text.matchAll(/"(\$treeView:[A-Za-z]+)"/g)) {
			AddMethod(Match[1]!, Relative);
		}

		if (Text.includes("DispatchSideCarRequest(")) {
			AddDynamic(Relative, "DispatchSideCarRequest");
		}
	}

	const Out = new Map<string, string[]>();

	for (const [Method, Files] of Methods) {
		Out.set(Method, [...Files].sort());
	}

	return { Dynamic, Methods: Out };
}

/** Returns the classification of one reverse key. */
function ClassifyReverseKey(Method: string): "LegacyAlias" | "Mapped" {

	return LegacyAliasReasons.has(Method) ? "LegacyAlias" : "Mapped";
}

describe("Cocoon reverse audit", () => {
	it("classifies every reverse table key and keeps the tables aligned", () => {
		const { Keys, Notifications, Requests, Targets } = CollectReverse();

		expect(Keys.size).toBeGreaterThan(300);

		expect(Keys.size).toBe(690);

		expect(Targets.size).toBeGreaterThan(150);

		const Unclassified: string[] = [];

		for (const [Method, Route] of Object.entries(Notifications)) {
			expect(Route.Kind, `${Method} notification kind`).toBe(
				"Notification",
			);

			if (!Route.Proxy) Unclassified.push(Method);
		}

		for (const [Method, Route] of Object.entries(Requests)) {
			expect(Route.Kind, `${Method} request kind`).toBe("Request");

			if (!Route.Proxy) Unclassified.push(Method);
		}

		expect(
			Unclassified,

			"reverse routes without a Proxy",
		).toEqual([]);

		for (const Method of Keys) {
			expect(
				["Mapped", "LegacyAlias"],

				`reverse key ${Method}`,
			).toContain(ClassifyReverseKey(Method));
		}

		const MissingLegacy: string[] = [];

		for (const Method of LegacyAliasReasons.keys()) {
			if (!Keys.has(Method)) MissingLegacy.push(Method);
		}

		expect(
			MissingLegacy,

			"legacy alias entries absent from Reverse.ts",
		).toEqual([]);

		const UnknownDynamic: string[] = [];

		for (const [Method, Route] of [
			...Object.entries(Notifications),

			...Object.entries(Requests),
		]) {
			if (
				typeof Route.Proxy !== "string" &&
				!DynamicProxyTargets[Method]
			) {
				UnknownDynamic.push(Method);
			}
		}

		expect(
			UnknownDynamic,

			"dynamic Proxy selectors without an audit entry",
		).toEqual([]);
	});

	it("per-method allowlist stays pinned", () => {
		expect(
			Object.keys(WorkbenchOnlyReasons),

			"legacy file-scoped allowlist entries",
		).toEqual([]);

		expect(
			Object.keys(WorkbenchOnlyFileMethods).sort().length,

			"WorkbenchOnlyFileMethods files",
		).toBe(15);

		expect(
			Object.values(WorkbenchOnlyFileMethods).reduce(
				(Total, Entry) => Total + Entry.Methods.length,

				0,
			),

			"WorkbenchOnlyFileMethods methods",
		).toBe(71);

		expect(
			Object.keys(WorkbenchOnlyCallbacks).length,

			"WorkbenchOnlyCallbacks entries",
		).toBe(8);
	});

	it("classifies every compiled workbench mainThread caller", () => {
		const { Keys, Targets } = CollectReverse();

		const Callers = CollectWorkbenchCallers();

		expect(Callers.size).toBeGreaterThan(400);

		const Unclassified: string[] = [];

		const Classified: Array<{
			Method: string;

			Result: "Allowlisted" | "LegacyAlias" | "Mapped";
		}> = [];

		for (const Evidence of [...Callers.entries()]
			.map(([Method, Files]): CallerEvidence => ({
				Files,

				Method,
			}))
			.sort((A, B) => A.Method.localeCompare(B.Method))) {
			const { Files, Method } = Evidence;

			if (Targets.has(Method)) {
				Classified.push({
					Method,

					Result: LegacyAliasReasons.has(Method)

						? "LegacyAlias"
						: "Mapped",
				});

				continue;
			}

			const Callback = WorkbenchOnlyCallbacks[Method];

			const Missing = Files.filter(
				(File) =>
					!(Callback && Callback.Files.includes(File)) &&
					!WorkbenchOnlyFileMethods[File]?.Methods.includes(Method) &&
					!WorkbenchOnlyReasons[File],
			);

			if (Missing.length > 0) {
				Unclassified.push(`${Method} (${Missing.join(", ")})`);

				continue;
			}

			Classified.push({ Method, Result: "Allowlisted" });
		}

		expect(
			Unclassified,

			"unclassified compiled workbench mainThread callers",
		).toEqual([]);

		expect(Classified.length).toBe(Callers.size);

		expect(
			Object.keys(WorkbenchOnlyCallbacks)
				.filter((Method) => !Callers.has(Method))
				.sort(),

			"WorkbenchOnlyCallbacks entries that no compiled caller uses",
		).toEqual([]);

		expect(
			Object.keys(WorkbenchOnlyCallbacks)
				.filter((Method) => Targets.has(Method))
				.sort(),

			"WorkbenchOnlyCallbacks entries that now have a reverse target",
		).toEqual([]);

		expect(
			Object.entries(WorkbenchOnlyFileMethods)
				.flatMap(([File, Entry]) =>
					Entry.Methods.filter(
						(Method) =>
							!Callers.get(Method)?.includes(File) ||
							Targets.has(Method),
					).map((Method) => `${File}:${Method}`),
				)
				.sort(),

			"WorkbenchOnlyFileMethods entries that are not live unmapped callers of that file",
		).toEqual([]);

		expect(
			Object.keys(WorkbenchOnlyReasons)
				.filter(
					(File) =>
						![...Callers.entries()].some(
							([Method, Files]) =>
								Files.includes(File) &&
								!Targets.has(Method) &&
								!WorkbenchOnlyCallbacks[Method]?.Files.includes(
									File,
								) &&
								!WorkbenchOnlyFileMethods[
									File
								]?.Methods.includes(Method),
						),
				)
				.sort(),

			"WorkbenchOnlyReasons files with no unmapped caller",
		).toEqual([]);

		expect(
			Keys.size,

			"reverse key count sanity",
		).toBeGreaterThan(0);
	});

	it("classifies every Mountain cocoon-main sender and dynamic sender", () => {
		const { Keys } = CollectReverse();

		const { Dynamic, Methods } = CollectMountainSenders();

		expect(Methods.size).toBeGreaterThan(80);

		const Unclassified: string[] = [];

		const Classified: Array<{
			Method: string;

			Result: "Allowlisted" | "LegacyAlias" | "Mapped";
		}> = [];

		for (const Method of [...Methods.keys()].sort()) {
			if (Keys.has(Method)) {
				Classified.push({
					Method,

					Result: ClassifyReverseKey(Method),
				});

				continue;
			}

			if (IntentionalUnmappedSenders[Method]) {
				Classified.push({ Method, Result: "Allowlisted" });

				continue;
			}

			if (
				TierChannelPrefixes.find(([Prefix]) =>
					Method.startsWith(Prefix),
				)
			) {
				Classified.push({ Method, Result: "Allowlisted" });

				continue;
			}

			const Files = Methods.get(Method) ?? [];

			Unclassified.push(`${Method} (${Files.join(", ")})`);
		}

		expect(
			Unclassified,

			"unclassified Mountain cocoon-main senders",
		).toEqual([]);

		expect(Classified.length).toBe(Methods.size);

		expect(
			[
				"$prepareCallHierarchy",

				"$prepareTypeHierarchy",

				"$resolveCodeAction",

				"$resolveCodeLens",

				"$resolveCompletionItem",

				"$resolveDocumentLink",

				"$resolveDropEdit",

				"$resolveInlayHint",

				"$resolvePasteEdit",

				"$resolveWorkspaceSymbol",
			].filter((Key) => !Methods.has(Key)),

			"language-feature prepare/resolve senders not witnessed by the Mountain scan",
		).toEqual([]);

		expect(
			[
				...new Set(
					Dynamic.map(({ File }) => File).filter(
						(File) => !DynamicSenderReasons[File],
					),
				),
			].sort(),

			"dynamic Mountain sender files without an audit reason",
		).toEqual([]);
	});

	it("classifies every ExtHost protocol method from the Rest facts", async () => {
		const { Proxies, Shapes } = await CollectExtHostProtocol();

		const { Keys, Notifications, Requests } = CollectReverse();

		const Pairs = CollectRoutePairs(Notifications, Requests);

		const Allowlisted = new Set<string>();

		for (const Entry of Object.values(WorkbenchOnlyFileMethods)) {
			for (const Method of Entry.Methods) Allowlisted.add(Method);
		}

		for (const Method of Object.keys(WorkbenchOnlyCallbacks)) {
			Allowlisted.add(Method);
		}

		const Unmapped = Object.keys(UnmappedProtocolMethods);

		const Missing: string[] = [];

		const MatchedUnmapped = new Set<string>();

		let Methods = 0;

		for (const [Interface, Members] of Shapes) {
			if (!Interface.startsWith("ExtHost")) continue;

			const Context = Interface.replace("Shape", "");

			const Names = new Set<string>([Context]);

			const Identifier = Proxies.get(Interface);

			if (Identifier) Names.add(Identifier);

			const Alias = ProtocolShapeAliases[Context];

			if (Alias) Names.add(Alias);

			for (const Method of Members) {
				Methods += 1;

				const Bare = Method.startsWith("$") ? Method.slice(1) : Method;

				if (
					[...Names].some(
						(Name) =>
							Pairs.has(`${Name}|${Method}`) ||
							Keys.has(`${Name}$${Bare}`),
					) ||
					Allowlisted.has(Method)
				)

					continue;

				const Explicit = [...Names]
					.map((Name) => `${Name}$${Bare}`)
					.find((Key) => Unmapped.includes(Key));

				if (Explicit) {
					MatchedUnmapped.add(Explicit);

					continue;
				}

				Missing.push(`${Interface}.${Method}`);
			}
		}

		expect(Methods, "ExtHost protocol methods read").toBe(489);

		expect(Missing, "unclassified ExtHost protocol methods").toEqual([]);

		expect(Unmapped.length, "UnmappedProtocolMethods entries").toBe(3);

		expect(
			[...MatchedUnmapped].sort(),

			"UnmappedProtocolMethods entries that classify a protocol method",
		).toEqual([...Unmapped].sort());

		expect(
			Object.keys(ProtocolShapeAliases),

			"ProtocolShapeAliases entries",
		).toEqual(["ExtHostNotebookDocumentsAndEditors"]);

		expect(ProtocolShapeAliases["ExtHostNotebookDocumentsAndEditors"]).toBe(
			"ExtHostNotebook",
		);

		for (const Reason of Object.values(UnmappedProtocolMethods)) {
			expect(Reason.trim().length).toBeGreaterThan(0);
		}
	});

	it("keeps compiled workbench proxy calls aligned with their ExtHost shape", () => {
		const { Notifications, Requests } = CollectReverse();

		const Pairs = CollectRoutePairs(Notifications, Requests);

		const Mismatched: string[] = [];

		for (const Dir of MainThreadDirs) {
			for (const File of WalkFiles(
				Dir,

				(Name) => /^mainThread.*\.js$/.test(Name),
			)) {
				const Text = fs.readFileSync(File, "utf8");

				const Name = path.basename(File);

				const Shapes = [
					...new Set(
						[
							...Text.matchAll(
								/ExtHostContext\.(ExtHost[A-Za-z0-9_]+)/g,
							),
						].map((Match) => Match[1]!),
					),
				];

				if (Shapes.length === 0) continue;

				for (const Match of Text.matchAll(
					/(?:_proxy|proxy|_actual)\.(\$[A-Za-z0-9_]+)/g,
				)) {
					const Method = Match[1]!;

					if (Shapes.some((Shape) => Pairs.has(`${Shape}|${Method}`)))

						continue;

					if (WorkbenchOnlyCallbacks[Method]?.Files.includes(Name))

						continue;

					if (
						WorkbenchOnlyFileMethods[Name]?.Methods.includes(Method)
					)

						continue;

					if (
						Shapes.some(
							(Shape) =>
								UnmappedProtocolMethods[
									`${Shape}$${Method.startsWith("$") ? Method.slice(1) : Method}`
								],
						)
					)

						continue;

					Mismatched.push(
						`${Name}: ${Method} (${Shapes.join(", ")})`,
					);
				}
			}
		}

		expect(
			Mismatched,

			"workbench proxy calls without a matching ExtHost shape route",
		).toEqual([]);
	});
});
