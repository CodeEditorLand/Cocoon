/**
 * # Cocoon/Test/MainThreadOwnership.test.ts: shared MainThread ownership policy, raw relay filter, and Relay forwarding.
 *
 * @module Test/MainThreadOwnership
 *
 * ## Contract
 *
 * - `LookupMainThreadOwnership` returns the explicit generated contract: all
 *   generated upstream rows are `StockRenderer`, Promise-returning rows carry
 *   `StockReply = AwaitRenderer` and `RequiresReplyRouting = true`, and unknown
 *   methods are explicit `Unclassified` decisions (never an implicit `Split`).
 * - `ShouldRelayExtHostFrame` / `QueueExtHostReply` relay stock-owned raw frames
 *   (including CSS document symbols) and withhold Mountain-owned frames.
 * - `CreateRelay` uses the shared reply route: non-AwaitRenderer StockRenderer
 *   rows return resolved `undefined` without contacting Mountain; AwaitRenderer
 *   rows use the renderer reply path with an attached ext-host sink and are
 *   refused with a typed `NoRendererSink` error when no renderer relay sink is
 *   attached (never forwarded to Mountain).
 */

import fs from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CreateReplyRoute } from "../Source/Protocol/Reply/Interface/ReplyRoute.js";

import {
	MainThreadMethodRows,
	MainThreadRawMethodContracts,
} from "../Source/Protocol/Generated/MainThreadProtocol.js";

import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
} from "../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import {
	LookupMainThreadOwnership,
	MainThreadOwnershipCounts,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

import {
	DecorationProviderEntries,
	ResetRelayState,
} from "../Source/Protocol/Relay.js";

import CreateRelay from "../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import {
	ReplyRoutingSnapshot,
	ResolveReplyDisposition,
	ResolveReplyRoute,
	SetRendererRelayAvailable,
} from "../Source/Protocol/Reply.js";

import AttachExtHost from "../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";
