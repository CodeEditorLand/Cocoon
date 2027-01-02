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
 *   Diagnostics and decoration methods stay `StockRenderer` on surface and raw
 *   lookups; non-MainThread surfaces forward to Mountain; raw methods shared by
 *   rows with conflicting reply contracts are explicit `Unclassified`
 *   stock-only raw relay while an unambiguous raw request/result method keeps
 *   its `RawMethodContract`; `RawRelay` and `MountainForward` stay mutually
 *   exclusive for every generated row and raw contract.
 * - `ShouldRelayExtHostFrame` / `QueueExtHostReply` relay stock-owned raw frames
 *   (including CSS document symbols) byte-identically, encode the
 *   `extensionHostMessage` payload byte-identically to `JSON.stringify`,
 *   quarantine malformed frames before the ownership filter, drop handshake
 *   bytes, and withhold Mountain-owned frames.
 * - `CreateRelay` uses the shared reply route: non-AwaitRenderer StockRenderer
 *   rows return resolved `undefined` without contacting Mountain; AwaitRenderer
 *   rows use the renderer reply path with an attached ext-host sink and are
 *   refused with a typed `NoRendererSink` error when no renderer relay sink is
 *   attached (never forwarded to Mountain); ownership counters report stock
 *   short-circuits, no-renderer refusals and Mountain forwards; stock-owned
 *   decoration registrations are not captured for the Sky aggregate provider.
 * - Every stock-owned `AwaitRenderer` row is refused without a renderer sink
 *   and a `MountainForward=false` row is never forwarded; with a renderer sink
 *   attached every row answers.
 * - `MUST` reset the Server reply queue, reply-routing state, renderer
 *   availability and suppressed handles before every test, and restore
 *   `process.env` and the Vitest module graph after every test.
 *
 * ## Limits
 *
 * - `RelayNotificationToMountain` and the Relay transport `Shared` flow are
 *   mocked; no live Mountain gRPC server is contacted.
 * - Raw frames are synthetic simple-JSON RPCProtocol frames and the generated
 *   rows are read from the checked-in `Source/Protocol/Generated/` projection.
 *
 * The test bodies, environment/state guards and route fixture live in
 * `Test/MainThreadOwnership/`; this module is the thin Vitest router that
 * registers them.
 */

import { afterEach, beforeEach, describe, it } from "vitest";

import ClassifyDiagnosticsAndDecorationsTest from "./MainThreadOwnership/Function/ClassifyDiagnosticsAndDecorations.js";

import ClassifyUnclassifiedAndMountainSurfacesTest from "./MainThreadOwnership/Function/ClassifyUnclassifiedAndMountainSurfaces.js";

import ClearSuppressedHandlesTest from "./MainThreadOwnership/Function/ClearSuppressedHandles.js";

import CountOwnershipContractTest from "./MainThreadOwnership/Function/CountOwnershipContract.js";

import CreateRelayRendererReplyPathTest from "./MainThreadOwnership/Function/CreateRelayRendererReplyPath.js";

import CreateRelaySharedReplyRouteTest from "./MainThreadOwnership/Function/CreateRelaySharedReplyRoute.js";

import EncodeExtensionHostMessagePayloadTest from "./MainThreadOwnership/Function/EncodeExtensionHostMessagePayload.js";

import IgnoreStockDecorationCaptureTest from "./MainThreadOwnership/Function/IgnoreStockDecorationCapture.js";

import KeepRelayAndMountainForwardExclusiveTest from "./MainThreadOwnership/Function/KeepRelayAndMountainForwardExclusive.js";

import QuarantineMalformedFramesTest from "./MainThreadOwnership/Function/QuarantineMalformedFrames.js";

import RefuseEveryAwaitRendererRowTest from "./MainThreadOwnership/Function/RefuseEveryAwaitRendererRow.js";

import RelayRawExtHostFramesTest from "./MainThreadOwnership/Function/RelayRawExtHostFrames.js";

import RelayStockContractFramesTest from "./MainThreadOwnership/Function/RelayStockContractFrames.js";

import ReportOwnershipCountersTest from "./MainThreadOwnership/Function/ReportOwnershipCounters.js";

import ResetEnvironment from "./MainThreadOwnership/Function/ResetEnvironment.js";

import ResetOnAttachAndDetachTest from "./MainThreadOwnership/Function/ResetOnAttachAndDetach.js";

import ResetTestState from "./MainThreadOwnership/Function/ResetTestState.js";

import ResolveReplyRoutesFromGeneratedContractTest from "./MainThreadOwnership/Function/ResolveReplyRoutesFromGeneratedContract.js";

import ResolveRequestResultWiresTest from "./MainThreadOwnership/Function/ResolveRequestResultWires.js";

import ShortCircuitStockRendererMethodsTest from "./MainThreadOwnership/Function/ShortCircuitStockRendererMethods.js";

beforeEach(ResetTestState);

afterEach(ResetEnvironment);

describe("MainThread ownership policy", () => {
	it(
		"counts the explicit contract and classifies all 35 language registrations as StockRenderer",

		CountOwnershipContractTest,
	);

	it(
		"classifies diagnostics and decoration methods as StockRenderer",

		ClassifyDiagnosticsAndDecorationsTest,
	);

	it(
		"marks non-upstream methods Unclassified and non-MainThread surfaces Mountain",

		ClassifyUnclassifiedAndMountainSurfacesTest,
	);

	it(
		"emits an explicit stock contract for request/result wires without Mountain forwarding",

		ResolveRequestResultWiresTest,
	);

	it(
		"keeps raw relay and Mountain forwarding mutually exclusive for every row and raw contract",

		KeepRelayAndMountainForwardExclusiveTest,
	);

	it(
		"resolves reply routes only from the explicit generated contract",

		ResolveReplyRoutesFromGeneratedContractTest,
	);

	it(
		"relays stock-owned raw frames and withholds Mountain-owned frames",

		RelayRawExtHostFramesTest,
	);

	it(
		"CreateRelay uses the shared reply route and refuses a renderer-reply row with no renderer sink",

		CreateRelaySharedReplyRouteTest,
	);
});

describe("raw ext-host frame ownership filter", () => {
	it(
		"encodes the extension-host message payload byte-identically to JSON.stringify",

		EncodeExtensionHostMessagePayloadTest,
	);

	it(
		"relays every stock-contract frame byte-identically",

		RelayStockContractFramesTest,
	);

	it(
		"quarantines malformed frames before the ownership filter and still drops handshake bytes",

		QuarantineMalformedFramesTest,
	);

	it("clears suppressed Mountain handles on reset", ClearSuppressedHandlesTest);

	it(
		"resets ownership state when the ext-host sink attaches and detaches",

		ResetOnAttachAndDetachTest,
	);
});

describe("CreateRelay ownership forwarding", () => {
	it(
		"returns resolved undefined without contacting Mountain for StockRenderer methods",

		ShortCircuitStockRendererMethodsTest,
	);

	it(
		"does not record stock-owned decoration handles for the Sky aggregate provider",

		IgnoreStockDecorationCaptureTest,
	);

	it(
		"reports stock short-circuits, no-renderer refusals, and Mountain forwards in the ownership counters",

		ReportOwnershipCountersTest,
	);

	it(
		"refuses stock AwaitRenderer rows without a renderer sink, forwards non-MainThread calls, and uses the renderer reply path with a sink",

		CreateRelayRendererReplyPathTest,
	);
});

describe("reply disposition negative controls", () => {
	it(
		"refuses every stock-owned AwaitRenderer row without a renderer sink and never forwards a MountainForward=false row",

		RefuseEveryAwaitRendererRowTest,
	);
});
