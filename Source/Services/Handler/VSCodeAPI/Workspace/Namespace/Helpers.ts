/**
 * @module Handler/VSCodeAPI/WorkSpaceNamespace/Helpers
 * @description
 * Shared utilities for the WorkSpaceNamespace shim: event subscription helper,
 * generic gRPC call wrapper, default exclude segments, glob-pattern extraction,
 * folder URI → fs-path conversion, and workspace folder resolution.
 */

import type { HandlerContext } from "../../../Handler/Context.js";

/**
 * Curried helper that subscribes a listener to a named event on
 * `Context.WorkSpaceEventEmitter` and returns a disposable.
 */
export const EventSubscriber =
	(Context: HandlerContext, EventName: string) =>
	(Listener: (...Arguments: any[]) => any) => {

		Context.WorkSpaceEventEmitter.on(EventName, Listener);

		return {
			dispose: () => {
				Context.WorkSpaceEventEmitter.removeListener(
					EventName,

					Listener,
				);
			},
		};
	};

/**
 * Fire a `sendRequest` on the Mountain client, swallowing any error and
 * returning `undefined` instead so callers never have to guard individually.
 */
export const Call = async <T>(
	Context: HandlerContext,

	Method: string,

	Parameters: unknown,
): Promise<T | undefined> => {

	try {
		return (await Context.MountainClient?.sendRequest(
			Method,

			Parameters,
		)) as T | undefined;
	} catch {
		return undefined;
	}
};

/**
 * Strict sibling of `Call`: a rejected request is an error, not `undefined`.
 *
 * `Call` is right for optional reads, where "no answer" is a meaningful result.
 * It is wrong for a mutation: a write, rename or configuration update that did
 * not happen must not resolve as though it did. Those call sites use this, so a
 * failure reaches the extension as a rejection instead of silence.
 *
 * A missing provider is also a failure - `Call`'s optional chaining turned an
 * absent Mountain client into `undefined`, which read as success.
 */
export const CallStrict = async <T>(
	Context: HandlerContext,

	Method: string,

	Parameters: unknown,
): Promise<T> => {

	const Client = Context.MountainClient;

	if (!Client) {
		throw new Error(`Selected provider unavailable: ${Method}`);
	}

	return (await Client.sendRequest(Method, Parameters)) as T;
};

// Directories that nearly every extension wants excluded from `findFiles`. The
// stub previously returned `[]`, which was conservative but broke
// `npm.hasPackageJson`, TS tsconfig discovery, and a handful of others. Now we
// walk the workspace ourselves; these prefixes keep the walk bounded.
export const DefaultExcludeSegments = new Set([
	".git",

	"node_modules",

	".astro",

	".next",

	".nuxt",

	".cache",

	".turbo",

	".pnpm",

	"Target",

	"target",

	"dist",

	"out",

	"build",

	".DS_Store",
]);

/**
 * Normalise VS Code's GlobPattern overloads to a plain string. Accepts a raw
 * string, a RelativePattern-shaped object, or a Uri-shaped object. We only
 * need the pattern - base resolution is handled by the workspace walk.
 */
export const ExtractGlobPattern = (Raw: unknown): string | undefined => {

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (Raw && typeof Raw === "object") {
		const Obj = Raw as Record<string, unknown>;

		if (typeof Obj["pattern"] === "string") return Obj["pattern"] as string;

		if (typeof Obj["glob"] === "string") return Obj["glob"] as string;
	}

	return undefined;
};

/**
 * Strip `file://` from a workspace-folder URI (string or UriComponents-ish
 * object) to get a filesystem path we can walk with `fs.readdir`.
 */
export const FolderToFSPath = (FolderURI: unknown): string | undefined => {

	const Raw =
		typeof FolderURI === "string"
			? FolderURI
			: ((FolderURI as Record<string, unknown>)?.["fsPath"] ??
				(FolderURI as Record<string, unknown>)?.["path"] ??
				(FolderURI as Record<string, unknown>)?.["external"]);

	if (typeof Raw !== "string" || Raw.length === 0) return undefined;

	if (Raw.startsWith("file:")) {
		try {
			return decodeURIComponent(new URL(Raw).pathname);
		} catch {
			return Raw.replace(/^file:\/\//, "");
		}
	}

	return Raw;
};

export type WorkSpaceFolderRecord = {
	uri: unknown;

	name: string;

	index: number;

	FSPath?: string;
};

export const ResolveWorkSpaceFolders = (
	Context: HandlerContext,
): WorkSpaceFolderRecord[] => {
	const InitWorkSpace = (Context.ExtensionHostInitData?.workspace ??
		Context.ExtensionHostInitData?.workspaceData ??
		{}) as {
		folders?: Array<{ uri: unknown; name: string; index: number }>;
	};

	return (InitWorkSpace.folders ?? []).map(
		(Folder): WorkSpaceFolderRecord => {
			const FSPath = FolderToFSPath(Folder?.uri);

			const Record: WorkSpaceFolderRecord = { ...Folder };

			if (typeof FSPath === "string") Record.FSPath = FSPath;

			return Record;
		},
	);
};
