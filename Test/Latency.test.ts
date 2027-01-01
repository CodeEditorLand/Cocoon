/**
 * # Cocoon/Test/Latency.test.ts: latency budget gate.
 *
 * @module Test/Latency
 *
 * ## Contract
 *
 * - `budgets are declared in one table`: `LatencyBudgets` equals
 *   `{ DispatchMs: 50, DriveDefaultMs: 0, RelayExecuteCommandMs: 5000,
 *   RelayProvideHoverMs: 5000, RelayProvideCompletionItemsMs: 5000 }`.
 * - `in-process MainContext dispatch stays within DispatchMs`: 200 calls to a
 *   registered `MainContext` handler measure p95 below `DispatchMs`.
 * - `Measure` reports monotonic uptime from the injected clock and ignores
 *   wall-clock jumps.
 * - `live HTTP/2 Relay calls stay within their budgets`: real `node:http2`
 *   server; `$executeCommand` (explicit Mountain route fixture),
 *   `$provideHover` and `$provideCompletionItems` each complete under their
 *   declared budget (one call each).
 * - `MUST` close every server and restore `process.env` after each test.
 *
 * ## Limits
 *
 * - Local loopback `node:http2` server, not Mountain; no cross-process
 *   histogram (single wall-clock elapsed per call).
 * - Budgets are generous enough for loaded CI machines; the gate catches
 *   order-of-magnitude regressions, not micro-jitter.
 */

import * as http2 from "node:http2";

import { CreateManualClock } from "@codeeditorland/common/Target/Function/Clock.js";

import { afterEach, describe, expect, it } from "vitest";

import { CreateReplyRoute } from "../Source/Protocol/Reply/Interface/ReplyRoute.js";

import { LatencyBudgets, Measure } from "../Source/Protocol/Latency.js";

import {
	NewLedger,
	RegisterMainContext,
} from "../Source/Protocol/MainContext.js";

import { CreateRelay } from "../Source/Protocol/Relay.js";

/** Explicit Mountain route fixture for transport latency measurement. */
const MountainRoute = CreateReplyRoute({
	Deferred: false,

	MountainForward: true,

	MountainReply: "RelayResult",

	Owner: "Mountain",

	RawRelay: false,

	Reason: "test: explicit Mountain route for Relay transport",

	Register: false,

	StockReply: "None",
});
