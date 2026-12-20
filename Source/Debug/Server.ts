/**
 * # Cocoon/Source/Debug/Server.ts: Cocoon-layer inspection HTTP server.
 *
 * @module Cocoon/Debug/Server
 *
 * ## Contract
 *
 * - `Start() -> number | null`: binds `127.0.0.1` on `DebugServerPortCocoon` (default `9934`) when `DebugServer` parses to `cocoon` or `both`; returns the port or `null`; idempotent while an instance exists.
 * - `Stop() -> void`: closes the listener and clears the instance.
 * - `RegisterHooks(Next: CommandHooks) -> void`: merges `ListCommands`/`ExecuteCommand`/`ListExtensions`/`Health` hooks.
 * - `GET /health`, `/layers`, `/extensions`, `/commands`, `/processes` and `POST /execute`, `/command` respond with JSON; `/health` carries `bridge` from `Hooks.Health?.() ?? null`; unknown routes answer `404`.
 * - Refuses `/execute` with no `js` or an unsupported `target`, `/command` with no `id`, and `/command` without an `ExecuteCommand` hook (mechanism: 400/503 JSON responses).
 * - Refuses to listen when `DebugServer` is unset, `0`, `false`, `off`, `no`, `1`, `true`, `on`, `yes`, `mountain`, `m`, `native`, or `rust` (mechanism: `ParseMode`/`CocoonEnabled`).
 * - `MUST` bind loopback only and answer every request as `application/json`.
 *
 * ## Limits
 *
 * - Does not gate on `NODE_ENV`: `Start()` has no production guard, so only the `DebugServer` value decides whether the listener starts.
 * - Does not report listen failures to the caller: `EADDRINUSE` is written to stderr and `Start()` still returns the port; `Stop()` does not await `close()`.
 * - `/execute` runs indirect `eval` in the Cocoon process with no timeout or isolation; the accepted `target` values (`extension-host`, `eh`, `cocoon`) all evaluate in the same process.
 * - `/extensions` and `/commands` return empty lists with `source: "unavailable"` until hooks are registered; malformed JSON bodies are treated as `{}`.
 */

import * as HTTP from "node:http";

type LayerMode = "off" | "mountain" | "cocoon" | "both";

function ParseMode(): LayerMode {
	const Raw = (process.env.DebugServer ?? "").trim().toLowerCase();

	if (
		Raw === "" ||
		Raw === "0" ||
		Raw === "false" ||
		Raw === "off" ||
		Raw === "no"
	)
		return "off";

	if (Raw === "mountain" || Raw === "m" || Raw === "native" || Raw === "rust")
		return "mountain";

	if (
		Raw === "cocoon" ||
		Raw === "c" ||
		Raw === "eh" ||
		Raw === "extension-host" ||
		Raw === "node"
	)
		return "cocoon";

	if (Raw === "both" || Raw === "all" || Raw === "dual") return "both";

	if (Raw === "1" || Raw === "true" || Raw === "on" || Raw === "yes")
		return "mountain"; // legacy: 1 = mountain-only

	return "off";
}

function CocoonEnabled(M: LayerMode): boolean {
	return M === "cocoon" || M === "both";
}

function MountainPort(): number {
	const V =
		process.env.DebugServerPortMountain ?? process.env.DebugServerPort;

	const N = V ? Number.parseInt(V, 10) : Number.NaN;

	return Number.isFinite(N) ? N : 9933;
}

function CocoonPort(): number {
	const V = process.env.DebugServerPortCocoon;

	const N = V ? Number.parseInt(V, 10) : Number.NaN;

	return Number.isFinite(N) ? N : 9934;
}

let ServerInstance: HTTP.Server | null = null;

/**
 * Hook supplied by the Cocoon command-router so `/command` and `/commands`
 * can introspect the extension-host command registry without import cycles.
 * Register it through `RegisterHooks` after the command service is ready.
 */
export interface CommandHooks {
	/** Returns an array of registered command IDs. */
	ListCommands?(): string[];

	/** Executes a registered command and returns the result. */
	ExecuteCommand?(Id: string, Args: readonly unknown[]): Promise<unknown>;

	/** Returns activated extension identifiers, if known. */
	ListExtensions?(): string[];

	/** Returns bridge health data merged into `/health` as `bridge`. */
	Health?(): Record<string, unknown>;
}

let Hooks: CommandHooks = {};

/** Late-binding registration. Call after the command service is constructed. */
export function RegisterHooks(Next: CommandHooks): void {
	Hooks = { ...Hooks, ...Next };
}

/**
 * Starts the Cocoon DebugServer if the env explicitly enables the Cocoon
 * layer. Safe to call unconditionally - it no-ops otherwise. Returns the
 * resolved port (or `null` if the server did not start).
 */
export function Start(): number | null {
	if (ServerInstance) return CocoonPort();

	const Mode = ParseMode();

	if (!CocoonEnabled(Mode)) return null;

	const Port = CocoonPort();

	const Server = HTTP.createServer((IncomingRequest, OutgoingResponse) => {
		HandleRequest(IncomingRequest, OutgoingResponse).catch((Err) => {
			try {
				OutgoingResponse.statusCode = 500;

				OutgoingResponse.setHeader("content-type", "application/json");

				OutgoingResponse.end(
					JSON.stringify({ error: String(Err?.stack ?? Err) }),
				);
			} catch {
				/* ignore */
			}
		});
	});

	Server.on("error", (Err: NodeJS.ErrnoException) => {
		// EADDRINUSE → previous instance left lingering; surface a clear log.
		process.stderr.write(
			`[CocoonDebug] listener error on ${Port}: ${Err.code ?? Err.message}\n`,
		);
	});

	Server.listen(Port, "127.0.0.1", () => {
		process.stderr.write(
			`[CocoonDebug] Cocoon layer listening on http://127.0.0.1:${Port} (mode=${Mode})\n`,
		);
	});

	ServerInstance = Server;

	return Port;
}

/** Stops the listener. Used by tests and graceful shutdown. */
export function Stop(): void {
	if (!ServerInstance) return;

	try {
		ServerInstance.close();
	} catch {
		/* ignore */
	}

	ServerInstance = null;
}

// ============================================================================
// Request handler
// ============================================================================

async function ReadJSONBody(
	IncomingRequest: HTTP.IncomingMessage,
): Promise<unknown> {
	const Chunks: Buffer[] = [];

	for await (const C of IncomingRequest) Chunks.push(C as Buffer);

	if (Chunks.length === 0) return {};

	try {
		return JSON.parse(Buffer.concat(Chunks).toString("utf8"));
	} catch {
		return {};
	}
}

function SendJSON(
	OutgoingResponse: HTTP.ServerResponse,

	Status: number,

	Body: unknown,
): void {
	const Text = JSON.stringify(Body);

	OutgoingResponse.statusCode = Status;

	OutgoingResponse.setHeader("content-type", "application/json");

	OutgoingResponse.setHeader(
		"content-length",

		Buffer.byteLength(Text).toString(),
	);

	OutgoingResponse.end(Text);
}

async function HandleRequest(
	IncomingRequest: HTTP.IncomingMessage,

	OutgoingResponse: HTTP.ServerResponse,
): Promise<void> {
	const ParsedURL = new URL(IncomingRequest.url ?? "/", "http://127.0.0.1");

	const Path = ParsedURL.pathname;

	const Method = (IncomingRequest.method ?? "GET").toUpperCase();

	// ---------- discovery -------------------------------------------------
	if (Method === "GET" && Path === "/health") {
		return SendJSON(OutgoingResponse, 200, {
			bridge: Hooks.Health?.() ?? null,

			capabilities: [
				"health",
				"layers",
				"execute",
				"extensions",
				"commands",
				"command",
				"processes",
			],
			layer: "cocoon",
			mode: ParseMode(),
			node: process.version,
			pid: process.pid,
			uptimeSeconds: Math.round(process.uptime()),
		});
	}

	if (Method === "GET" && Path === "/layers") {
		return SendJSON(OutgoingResponse, 200, {
			cocoon: { enabled: CocoonEnabled(ParseMode()), port: CocoonPort() },
			mode: ParseMode(),
			mountain: {
				enabled: ParseMode() !== "cocoon" && ParseMode() !== "off",
				port: MountainPort(),
			},
		});
	}

	// ---------- EH eval ---------------------------------------------------
	if (Method === "POST" && Path === "/execute") {
		const Body = (await ReadJSONBody(IncomingRequest)) as {
			js?: string;

			target?: string;
		};

		const JavaScriptSource = String(Body.js ?? "");

		if (!JavaScriptSource)
			return SendJSON(OutgoingResponse, 400, { error: "missing js" });

		const Target = Body.target ?? "extension-host";

		if (
			Target !== "extension-host" &&
			Target !== "eh" &&
			Target !== "cocoon"
		)
			return SendJSON(OutgoingResponse, 400, {
				error: `unsupported target: ${Target}`,
			});

		try {
			// Indirect eval so the script runs in the global scope.
			const Result = await (0, eval)(JavaScriptSource);

			return SendJSON(OutgoingResponse, 200, {
				ok: true,
				result: SafeSerialize(Result),
			});
		} catch (Err) {
			return SendJSON(OutgoingResponse, 500, {
				error: String((Err as Error)?.stack ?? Err),
				ok: false,
			});
		}
	}

	// ---------- introspection --------------------------------------------
	if (Method === "GET" && Path === "/extensions") {
		try {
			const Ids = Hooks.ListExtensions?.() ?? [];

			return SendJSON(OutgoingResponse, 200, {
				extensions: Ids,
				source: Hooks.ListExtensions ? "hook" : "unavailable",
			});
		} catch (Err) {
			return SendJSON(OutgoingResponse, 500, {
				error: String((Err as Error)?.message ?? Err),
			});
		}
	}

	if (Method === "GET" && Path === "/commands") {
		try {
			const Ids = Hooks.ListCommands?.() ?? [];

			return SendJSON(OutgoingResponse, 200, {
				commands: Ids,
				source: Hooks.ListCommands ? "hook" : "unavailable",
			});
		} catch (Err) {
			return SendJSON(OutgoingResponse, 500, {
				error: String((Err as Error)?.message ?? Err),
			});
		}
	}

	if (Method === "POST" && Path === "/command") {
		const Body = (await ReadJSONBody(IncomingRequest)) as {
			id?: string;

			args?: unknown[];
		};

		const Id = String(Body.id ?? "");

		const Args = Array.isArray(Body.args) ? Body.args : [];

		if (!Id)
			return SendJSON(OutgoingResponse, 400, { error: "missing id" });

		if (!Hooks.ExecuteCommand)
			return SendJSON(OutgoingResponse, 503, {
				error: "ExecuteCommand hook not registered",
			});

		try {
			const Result = await Hooks.ExecuteCommand(Id, Args);

			return SendJSON(OutgoingResponse, 200, {
				ok: true,
				result: SafeSerialize(Result),
			});
		} catch (Err) {
			return SendJSON(OutgoingResponse, 500, {
				error: String((Err as Error)?.stack ?? Err),
				ok: false,
			});
		}
	}

	if (Method === "GET" && Path === "/processes") {
		const Mem = process.memoryUsage();

		return SendJSON(OutgoingResponse, 200, {
			arch: process.arch,
			heapTotalMb: Math.round(Mem.heapTotal / 1024 / 1024),
			heapUsedMb: Math.round(Mem.heapUsed / 1024 / 1024),
			pid: process.pid,
			platform: process.platform,
			ppid: process.ppid,
			rssMb: Math.round(Mem.rss / 1024 / 1024),
			uptimeSeconds: Math.round(process.uptime()),
		});
	}

	SendJSON(OutgoingResponse, 404, {
		error: "not found",
		method: Method,
		path: Path,
	});
}

/**
 * Best-effort JSON serialization. Returns `null` for `undefined`, `V` itself
 * when `JSON.stringify` succeeds, and `String(V)` when it throws (cycles,
 * BigInt).
 */
function SafeSerialize(V: unknown): unknown {
	if (V === undefined) return null;

	try {
		JSON.stringify(V);

		return V;
	} catch {
		return String(V);
	}
}
