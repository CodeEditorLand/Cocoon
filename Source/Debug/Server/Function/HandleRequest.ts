/**
 * # Cocoon/Source/Debug/Server/Function/HandleRequest.ts: routes one Debug server HTTP request.
 *
 * @module Cocoon/Debug/Server/Function/HandleRequest
 */

import type * as HTTP from "node:http";

import { ReadEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import Compiled from "../../../Configuration/Variants/Function/Compiled.js";

import State from "../Value/State.js";

import CocoonEnabled from "./CocoonEnabled.js";

import CocoonPort from "./CocoonPort.js";

import ParseMode from "./ParseMode.js";

import ReadJSONBody from "./ReadJSONBody.js";

import SafeSerialize from "./SafeSerialize.js";

import SendJSON from "./SendJSON.js";

/** Handles one request: discovery, EH eval, introspection and 404 fallback. */
export default async (
	IncomingRequest: HTTP.IncomingMessage,

	OutgoingResponse: HTTP.ServerResponse,
): Promise<void> => {

	const Path = new URL(IncomingRequest.url ?? "/", "http://127.0.0.1")
		.pathname;

	const Method = (IncomingRequest.method ?? "GET").toUpperCase();

	// ---------- discovery -------------------------------------------------
	if (Method === "GET" && Path === "/health") {
		return SendJSON(OutgoingResponse, 200, {
			bridge: (await State.Hooks.Health?.()) ?? null,

			build: Compiled(),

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
				port: ((): number => {
					const V =
						ReadEnvironmentText("DebugServerPortMountain") ??
						ReadEnvironmentText("DebugServerPort");

					const N = V ? Number.parseInt(V, 10) : Number.NaN;

					return Number.isFinite(N) ? N : 9933;
				})(),
			},
		});
	}

	// ---------- EH eval ---------------------------------------------------
	if (Method === "POST" && Path === "/execute") {
		const Body = ((await ReadJSONBody(IncomingRequest)) ?? {}) as {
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
			return SendJSON(OutgoingResponse, 200, {
				extensions: State.Hooks.ListExtensions?.() ?? [],
				source: State.Hooks.ListExtensions ? "hook" : "unavailable",
			});
		} catch (Err) {
			return SendJSON(OutgoingResponse, 500, {
				error: String((Err as Error)?.message ?? Err),
			});
		}
	}

	if (Method === "GET" && Path === "/commands") {
		try {
			return SendJSON(OutgoingResponse, 200, {
				commands: State.Hooks.ListCommands?.() ?? [],
				source: State.Hooks.ListCommands ? "hook" : "unavailable",
			});
		} catch (Err) {
			return SendJSON(OutgoingResponse, 500, {
				error: String((Err as Error)?.message ?? Err),
			});
		}
	}

	if (Method === "POST" && Path === "/command") {
		const Body = ((await ReadJSONBody(IncomingRequest)) ?? {}) as {
			id?: string;

			args?: unknown[];
		};

		const ID = String(Body.id ?? "");

		const Args = Array.isArray(Body.args) ? Body.args : [];

		if (!ID)

			return SendJSON(OutgoingResponse, 400, { error: "missing id" });

		if (!State.Hooks.ExecuteCommand)

			return SendJSON(OutgoingResponse, 503, {
				error: "ExecuteCommand hook not registered",
			});

		try {
			return SendJSON(OutgoingResponse, 200, {
				ok: true,
				result: SafeSerialize(
					await State.Hooks.ExecuteCommand(ID, Args),
				),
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
};
