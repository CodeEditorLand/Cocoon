# [Cocoon][Cocoon] 🦋 Implementation Summary

[**Land**][Land] 🏞️ is composed of 17 Elements: [`Air`][Air] 🪁,
[`Cache`][Cache] 📦, [`Cocoon`][Cocoon] 🦋, [`Common`][Common] 🧑🏻‍🏭,
[`Echo`][Echo] 📣, [`Exchange`][Exchange] 🔁, [`Grove`][Grove] 🌳,
[`Maintain`][Maintain] 💪🏻, [`Mist`][Mist] 🌫️, [`Mountain`][Mountain] ⛰️,
[`Rest`][Rest] ⛱️, [`SideCar`][SideCar] 🚃, [`Sky`][Sky] 🌌, [`Vine`][Vine] 🌿,
[`Water`][Water] 💧, [`Wind`][Wind] 🍃, and [`Worker`][Worker] 🍩.
[`Water`][Water] 💧 is a retired VS Code parity research archive excluded from
the root Cargo workspace; the other 16 Elements are active and buildable.

[`Cocoon`][Cocoon] 🦋 is the Node.js extension-host Element of Land. It hosts
the vanilla VS Code extension host compiled by [`Rest`][Rest] ⛱️ in a single
Node process and connects that host to [`Mountain`][Mountain] ⛰️ over
[`Vine`][Vine] 🌿 gRPC. This summary maps the current implementation: the
subsystems in the tree, what each one does, the capabilities the Element
provides, and the boundaries it keeps. [Architecture.md][Architecture] and
[DeepDive.md][DeepDive] are the authority for the current design.

---

## Table of Contents 📑

1. [What Cocoon Is](#what-cocoon-is)
2. [Subsystem Map](#subsystem-map)
3. [Subsystem Responsibilities](#subsystem-responsibilities)
4. [Current Capabilities](#current-capabilities)
5. [Boundaries and Non-Goals](#boundaries-and-non-goals)
6. [Runtime Limits](#runtime-limits)
7. [Verification and Build Gates](#verification-and-build-gates)
8. [Related Documentation](#related-documentation)

---

## What [Cocoon][Cocoon] 🦋 Is

[`Cocoon`][Cocoon] 🦋 is a small TypeScript/Node wrapper around the compiled VS
Code extension host. The Element owns process startup, extension-host handshake,
InitData construction, MainContext classification, ExtHostContext drive and
reverse dispatch, [`Vine`][Vine] 🌿 gRPC transport, telemetry, diagnostics, and
build configuration. The extension API implementation itself comes from
Microsoft's code compiled by [`Rest`][Rest] ⛱️.

| Attribute             | Value                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Language              | `TypeScript` on Node.js                                                                                                            |
| Role                  | Node.js extension-host Element of Land                                                                                             |
| Hosted code           | [`Rest`][Rest] ⛱️'s compiled VS Code tree (`@codeeditorland/rest` or a local build)                                                |
| Extension-host RPC    | VS Code `RPCProtocol`, `MainContext`, `ExtHostContext`                                                                             |
| Default process model | Single process; in-process extension host                                                                                          |
| Native link           | [`Vine`][Vine] 🌿 gRPC, loopback only, token-authenticated, optionally TLS-wrapped                                                 |
| Policy and restart    | [`Mountain`][Mountain] ⛰️ owns policy, state, health, and restart                                                                  |
| Telemetry             | OTLP only, dev-opt-in                                                                                                              |
| Diagnostics           | Loopback debug server on `DebugServerPortCocoon`                                                                                   |
| Source size           | 980 TypeScript files: 10 top-level directories plus `Export.ts`, `Command.ts`, and three scripts; 5 files carry a generated header |
| Tests                 | 46 `*.test.ts` files under `Test/` and `Test/Protocol/`                                                                            |

```mermaid
graph TB
    subgraph Cocoon["Cocoon process"]
        MAIN["Bootstrap/Implementation/Cocoon/Main.ts"]
        PROTOCOL["Protocol/*"]
        BRIDGE["Bridge/MainContext.ts"]
        DEBUG["Debug/Server.ts"]
        TELEMETRY["Telemetry/OTLPBridge.ts"]
        LOG["Services/Dev/Log.ts + Utility/Land/Fix/Log.ts"]
    end

    REST["Rest compiled extension host"] --> MAIN
    MAIN --> PROTOCOL
    PROTOCOL --> BRIDGE
    MAIN --> DEBUG
    MAIN --> TELEMETRY
    MAIN --> LOG
    PROTOCOL <-->|"Vine gRPC"| MOUNTAIN["Mountain"]
```

> [!IMPORTANT]
>
> [`Cocoon`][Cocoon] 🦋 does not implement or translate the `vscode` API. It
> hosts [`Rest`][Rest] ⛱️'s `extensionHostProcess.js`, supplies `MainContext`
> handlers, drives `ExtHostContext` proxies, and carries native calls to
> [`Mountain`][Mountain] ⛰️.

---

## Subsystem Map 🗺️

`Source/` has ten top-level directories plus the `Export.ts` and `Command.ts`
contract files and three script entry points. The largest subsystem is
`Source/Protocol`, which holds the process and protocol boundaries; the rest of
the tree supplies entry points, build configuration, diagnostics, and logging.

| Subsystem     | Path                                     | Files                | Role                                                                                                                                                                                     |
| ------------- | ---------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bootstrap     | `Source/Bootstrap`                       | 35                   | Process entry, hosting and transport selection, handshake port, child/worker/stdio variants, lifecycle helpers                                                                           |
| Bridge        | `Source/Bridge`                          | 5                    | `RegisterBridge` handler wiring for MainContext Relay                                                                                                                                    |
| Command       | `Source/Command` (+ `Source/Command.ts`) | 3 + 1                | Typed no-renderer-sink command route policy rows                                                                                                                                         |
| Configuration | `Source/Configuration`                   | 57                   | Route policy mirror, build/hosting/transport variants, bundle plan                                                                                                                       |
| Protocol      | `Source/Protocol`                        | 828                  | MainContext, Relay, Reply, Reverse, Drive, InitData, Handshake, Socket, Server, [`Rest`][Rest] ⛱️, Tiles, Latency, EditorFlow, ReverseDefaults, RunLog, Ownership, Validation, Generated |
| Debug         | `Source/Debug`                           | 16                   | Loopback inspection HTTP server                                                                                                                                                          |
| Hooks         | `Source/Hooks`                           | 16                   | Optional Telemetry, Debug, and DevLog hooks gated by `LAND_COCOON_HOOKS`                                                                                                                 |
| Services      | `Source/Services`                        | 2                    | `[DEV:<TAG>]` diagnostic logger                                                                                                                                                          |
| Telemetry     | `Source/Telemetry`                       | 15                   | OTLP configuration and fire-and-forget span exporter                                                                                                                                     |
| Utility       | `Source/Utility`                         | 1                    | `[LandFix:<Tag>]` structured logger                                                                                                                                                      |
| Export        | `Source/Export.ts`                       | 1                    | Export dialect and payload contracts scanned by [`Exchange`][Exchange] 🔁                                                                                                                |
| Test          | `Test`                                   | 46 `*.test.ts` files | Vitest gates plus fixtures and support                                                                                                                                                   |
| Generated     | `Configuration/Generated`                | 0                    | Empty; Maintain Codegen MainThreadProtocol owns `Source/Protocol/Generated/MainThreadProtocol.ts`                                                                                        |

> [!NOTE]
>
> `Source/Protocol` counts include the generated tables under
> `Source/Protocol/Generated`: `MainThreadProtocol.ts`, `ReverseRoutes.ts`,
> `ReverseProtocol.ts`, and `ReverseAdapters.ts`, plus the authored
> `ReversePolicy.ts` policy with its generated `RouteFacts` parity section.
> `Configuration/Generated` carries no generated table: Maintain Codegen
> `MainThreadProtocol` owns `MainThreadProtocol.ts` (565 method rows, 89 shape
> rows over 86 shapes, and the canonical digest), and Maintain Codegen `Reverse`
> owns the reverse tables. Maintain Codegen Route owns the generated
> `Source/Configuration/Route/Value/RoutePolicies.ts`.

---

## Subsystem Responsibilities 🧩

### Bootstrap

`Source/Bootstrap/Implementation/Cocoon/Main.ts` is the composition root. It
delegates to the protocol boundaries, starts the debug hook, selects hosting and
transport, starts the [`Vine`][Vine] 🌿 gRPC server, listens for the
extension-host connection, runs the handshake, and imports [`Rest`][Rest] ⛱️'s
`extensionHostProcess.js` in-process.

- `Hosting.ts` selects `CocoonInProcess`, `CocoonChild`, `WebWorker`,
  `ServerChild`, `None`, or `Unsupported` from the route and environment.
- `Child.ts`, `Worker.ts`, and `Stdio.ts` are the explicit non-default hosting
  entries. `Port.ts` runs the shared Ready/InitData/Initialized handshake over a
  `MessagePortLike` transport.
- `Lifecycle.ts` supplies exit-code naming, the 5000 ms termination budget,
  parent-liveness watching, reconnection grace, and child termination helpers.
- `Source/Run.sh` is the development compile-and-watch script;
  `Source/prepublishOnly.sh` is the variant build entry.

### Bridge

`Source/Bridge/MainContext.ts` exports `RegisterBridge`, the handler wiring for
the `Bridge` content variant and for `Main.ts`. It delegates classification to
`Source/Protocol/MainContext.ts` and transport to `Source/Protocol/Relay.ts`; it
owns no classification or transport logic itself. `Main.ts` wraps the Relay hook
to count in-flight storage RPCs for the exit gate and passes a telemetry hook.

### Configuration

`Source/Configuration/Route.ts` mirrors [`Vine`][Vine] 🌿's route record and
policy table: 80 route policy rows (projected from
`Common::Domain::Route::Routes`: 45 numbered/variant rows plus 35 named rows),
39 build profiles, 13 overlays, and 23 [`Mountain`][Mountain] ⛰️ presets.
`Source/Configuration/Variants.ts` defines content variants, hosting rows,
transport rows, and the selection functions.
`Source/Configuration/BundlePlan.ts` writes the define and target files that
`Rest Bundle` reads.

The compiled output lands under `Configuration/` (`Route.js`, `Variants.js`,
`BundlePlan.js`) and is consumed by the build scripts. `Source/Configuration`
stays the authored source.

### Protocol

`Source/Protocol` is the boundary layer. Each top-level module except
`Source/Protocol/Generated/` is a barrel over an implementation directory.

| Module                                         | Responsibility                                                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MainContext.ts`                               | Classifies every MainContext method: generated `Relay` rows, six `Native` overrides, `Upstream` reserved, unknown `Discard`; keeps the ledger           |
| `Reply.ts`                                     | Typed reply routing: `ResolveReplyDisposition`, `ReplyEnvelope`, renderer-reply tracking, and frame routing                                             |
| `Relay.ts`                                     | `CreateRelay` route-aware gRPC transport to [`Mountain`][Mountain] ⛰️'s `Vine.CocoonService/ProcessMountainRequest`                                     |
| `Reverse.ts`                                   | Reverse dispatcher for `cocoon:notify` and `cocoon:request` methods onto `ExtHostContext` proxies                                                       |
| `Drive.ts`                                     | Startup drive calls into `ExtHostWorkspace`, `ExtHostConfiguration`, and `ExtHostExtensionService`                                                      |
| `InitData.ts`                                  | `BuildInitData`, `NormalizeInitData`, extension scan, product resolution, commit and packaging verification                                             |
| `Handshake.ts`                                 | `wait-ready` -> `wait-initialized` -> `rpc` state machine with a 30000 ms default timeout                                                               |
| `Socket.ts`                                    | Named pipe or Unix socket listener, inherited socket descriptor, and transport plan                                                                     |
| `Server.ts`                                    | [`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC server: `ProcessMountainRequest`, `SendMountainNotification`, `CancelOperation`, `OpenChannelFromMountain` |
| `Rest.ts`                                      | `ResolveOut` for [`Rest`][Rest] ⛱️'s compiled output and `extensionHostProcess.js` entry                                                                |
| `Tiles.ts`                                     | `CocoonTiles` registry (12 rows) and `InitDataDefaults`                                                                                                 |
| `Latency.ts`                                   | Declared latency budgets and `Measure`                                                                                                                  |
| `EditorFlow.ts`                                | Per-dispatcher document, editor, selection, and tab mirror with explicit transitions                                                                    |
| `ReverseDefaults.ts`                           | Buffer conversion, terminate-frame send, lifecycle cell, and storage-call tracking                                                                      |
| `RunLog.ts`                                    | Run-scoped extension-host log segmentation (`PrepareRunLog`, `InstallRunScopedExtensionHostLog`)                                                        |
| `Ownership/`                                   | `SurfaceDescriptorOwnership`, `ExtHostFrameOwnership`, `MainThreadEffect` projections of the generated ownership contract                               |
| `Validation/`                                  | `ValidateExtHostFrame`, `EncodeExtHostFrame`, and frame quarantine helpers                                                                              |
| `Source/Protocol/Generated/ReversePolicy.ts`   | Authored reverse-route policy and audit tables, plus the generated `RouteFacts` parity section                                                          |
| `Source/Protocol/Generated/ReverseRoutes.ts`   | Generated route rows (681 rows, 345 notifications, 336 requests, 677 distinct routes); do not hand-edit                                                 |
| `Source/Protocol/Generated/ReverseProtocol.ts` | Generated reverse protocol proxies and shapes; do not hand-edit                                                                                         |
| `Source/Protocol/Generated/ReverseAdapters.ts` | Generated transparent marshalling rows; do not hand-edit                                                                                                |

### Command

`Source/Command.ts` exports typed no-renderer-sink command route policy rows
(`ResolveCommandRoutePolicy`, `NoRendererSinkRouteOf`,
`HasNoRendererSinkPolicy`). The rows wrap the shared `ResolveReplyDisposition`
decision from `Source/Protocol/Reply.ts`; the implementation lives in
`Source/Command/`.

### Debug

`Source/Debug/Server.ts` is a loopback HTTP inspection server for the
[`Cocoon`][Cocoon] 🦋 layer. It starts only when `DebugServer` parses to
`cocoon` or `both`, binds `127.0.0.1` on `DebugServerPortCocoon` (default
`9934`, `0` = ephemeral), and exposes:

- `GET /health`, `/layers`, `/extensions`, `/commands`, `/processes`
- `POST /execute`, `/command`

`Ready()` resolves the actual bound port, and `Stop()` resolves after close.
`/health` carries the `MainContext` ledger at `bridge.MainContext`, the
`Lifecycle` snapshot, and `ReplyRouting` when `Main.ts` registers the health
hook, plus build information from `Compiled()` in
`Source/Configuration/Variants.ts`. The server has no production guard; the
`DebugServer` value alone decides whether it starts.

### Hooks

`Source/Hooks` contains optional Telemetry, Debug, and DevLog hooks.
`HooksEnabled(Name)` reads `LAND_COCOON_HOOKS`: unset or empty enables every
hook, `none` disables all hooks, and a comma-separated list enables only the
named hooks. Each hook still applies its own environment gate.

### Telemetry

`Source/Telemetry/Configuration.ts` reads `Pipe`, `Emit`, and `Capture`.
`Source/Telemetry/OTLPBridge.ts` POSTs one `resourceSpans` payload to
`<Pipe>/v1/traces` with a 200 ms timeout, disables export for the process on the
first failure, and never retries. `Emit` is true only when `Emit` and `Capture`
are true and `NODE_ENV !== "production"`.

`.env.Land.Telemetry` is the sample overlay: `Pipe=http://127.0.0.1:4318`,
`Emit=false`, `Capture=false`, `Trace=`, and `Record=0`. `Record` gates
[`Mountain`][Mountain] ⛰️'s dev-log file sink, not an OTLP payload mirror.

### Logging

- `Source/Services/Dev/Log.ts` writes `[DEV:<TAG>]` lines to stdout when `Trace`
  enables the tag; `all` and `short` enable every tag.
- `Source/Utility/Land/Fix/Log.ts` writes `[LandFix:<Tag>]` lines gated by
  `Mend`: `off` silences output, `short` is the default format, `long` adds
  ISO-8601 timestamps and debug output, and a comma-separated value acts as a
  tag allowlist.

### Export

`Source/Export.ts` declares the export dialect and payload contracts:
`cocoon.ext-host@0.1|protocol,relay,service`, with `protocol`, `relay`, and
`service` payload rows. [`Exchange`][Exchange] 🔁 scans the file; it is not a
runtime registry.

### Build and scripts

[`Cocoon`][Cocoon] 🦋 keeps its own build and smoke scripts: `Source/Run.sh`,
`Source/prepublishOnly.sh`, and `Source/Smoke.mjs`. [`Maintain`][Maintain] 💪🏻
owns the build/update/format CLI.

- `Source/Run.sh` compiles `Source/Configuration` to `Configuration/`, then runs
  `Rest Watch` over `Source` into `Target`.
- `Source/prepublishOnly.sh` validates the content variant and build mode,
  compiles configuration, compiles `Source` to `Target`, and bundles the
  selected entry with `Rest Bundle`.
- `Source/Smoke.mjs` builds every content variant, load-checks the outputs, runs
  the route smokes, and writes `Target/receipts/Build.json`.

`Rest Compile` uses OXC to compile the module tree; `Rest Bundle` uses Rolldown
to bundle the self-contained Bootstrap entries.

---

## Current Capabilities ✅

| Capability                                          | Where                                                                                  | Status |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- | ------ |
| Single-process in-process host                      | `Source/Bootstrap/Implementation/Cocoon/Main.ts`                                       | ✅     |
| Explicit Child, Worker, and Stdio hosting           | `Source/Bootstrap/Implementation/Cocoon/Child.ts`, `Worker.ts`, `Stdio.ts`             | ✅     |
| Hosting and transport selection                     | `Source/Configuration/Variants.ts`, `Source/Protocol/Socket.ts`                        | ✅     |
| Ready/InitData/Initialized handshake                | `Source/Protocol/Handshake.ts`, `Source/Bootstrap/Implementation/Cocoon/Port.ts`       | ✅     |
| InitData synthesis and normalization                | `Source/Protocol/InitData.ts`                                                          | ✅     |
| MainContext classification and ledger               | `Source/Protocol/MainContext.ts`                                                       | ✅     |
| Reply routing and no-renderer-sink refusal          | `Source/Protocol/Reply.ts`, `Source/Protocol/Ownership/`                               | ✅     |
| Run-scoped extension-host log                       | `Source/Protocol/RunLog.ts`                                                            | ✅     |
| Raw ext-host frame validation and ownership filter  | `Source/Protocol/Validation/`, `Source/Protocol/Ownership/`                            | ✅     |
| Route-aware gRPC Relay to [`Mountain`][Mountain] ⛰️ | `Source/Protocol/Relay.ts`                                                             | ✅     |
| [`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC server | `Source/Protocol/Server.ts`                                                            | ✅     |
| Reverse dispatch onto ExtHostContext proxies        | `Source/Protocol/Reverse.ts`                                                           | ✅     |
| ExtHostContext startup drive                        | `Source/Protocol/Drive.ts`                                                             | ✅     |
| Editor, selection, and tab mirroring                | `Source/Protocol/EditorFlow.ts`                                                        | ✅     |
| Graceful shutdown and storage flush                 | `Source/Protocol/ReverseDefaults.ts`, `Source/Bootstrap/Implementation/Cocoon/Main.ts` | ✅     |
| Loopback inspection server                          | `Source/Debug/Server.ts`                                                               | ✅     |
| OTLP-only dev-opt-in telemetry                      | `Source/Telemetry/Configuration.ts`, `Source/Telemetry/OTLPBridge.ts`                  | ✅     |
| Tag-filtered and structured logging                 | `Source/Services/Dev/Log.ts`, `Source/Utility/Land/Fix/Log.ts`                         | ✅     |
| Variant build and smoke receipt                     | `Source/prepublishOnly.sh`, `Source/Smoke.mjs`                                         | ✅     |
| Vitest, type-check, and smoke gates                 | `Test`, `vitest.config.ts`, `tsconfig.check.json`                                      | ✅     |

---

## Boundaries and Non-Goals 🚧

- **Not a `vscode` API implementation.** [`Rest`][Rest] ⛱️ owns the compiled
  extension host, `RPCProtocol`, `MainContext`, and `ExtHostContext`.
  [`Cocoon`][Cocoon] 🦋 does not reimplement or translate the API.
- **Not the policy or health owner.** [`Mountain`][Mountain] ⛰️ owns policy,
  state, the health monitor, and restart. A crash in the hosted extension host
  exits the [`Cocoon`][Cocoon] 🦋 process; [`Mountain`][Mountain] ⛰️ restarts
  it.
- **Not the UI.** [`Wind`][Wind] 🍃 and [`Sky`][Sky] 🌌 own the UI and channel
  bridge. Window and dialog calls travel through [`Mountain`][Mountain] ⛰️.
- **Not [`Grove`][Grove] 🌳.** [`Grove`][Grove] 🌳 is the separate Rust/WASM
  extension host (`Provides: ["extension-host"]`, Wasmtime sandbox). It does not
  replace [`Cocoon`][Cocoon] 🦋's Node host for npm extensions.
- **No default child process.** The in-process host is the default. The Child,
  Worker, and Stdio variants remain available for explicit selection by route or
  environment.
- **No extension-host sandbox.** The hosted extension host inherits
  `process.env` plus the `LAND_*` and `VSCODE_*` values [`Cocoon`][Cocoon] 🦋
  sets.
- **No generic method-to-RPC mapping.** `ProcessMountainRequest` reaches the
  ext-host proxies only through the `Source/Protocol/Reverse.ts` table; unmapped
  methods answer explicit `Cocoon:Reverse:Unmapped*` errors.
- **Browser DOM worker via thin shim.** `WebWorker` runs `RunWorker`, which
  selects the upstream browser `extensionHostWorker.js` original when the Rest
  output carries it (`ResolveWorkerEntry`, flavor `ExtensionHostWorker`) and
  hosts it in a `worker_threads` Worker behind `BrowserWorkerSource` (minimal
  DOM-worker globals + fetch-backed `XMLHttpRequest`); otherwise it hosts the
  Node `extensionHostProcess.js` entry. `IndexedDB`/`caches` are not provided
  under Node `worker_threads`.
- **No OTLP batching, retry, or exit flush.** Each span is one HTTP POST with a
  200 ms timeout; export disables itself on the first failure.
- **No production guard on the debug server.** `DebugServer` alone decides
  whether the loopback listener starts.
- **Cleartext gRPC server.** [`Cocoon`][Cocoon] 🦋's gRPC server is cleartext
  HTTP/2; TLS termination is [`Mountain`][Mountain] ⛰️'s responsibility.
- **No mandatory token.** When `VINE_AUTH_TOKEN` is unset, the loopback server
  accepts any caller.
- **No hand-edited generated files.**
  `Source/Protocol/Generated/MainThreadProtocol.ts` is generated by
  `Maintain Codegen MainThreadProtocol`; `ReverseRoutes.ts`,
  `ReverseProtocol.ts`, and `ReverseAdapters.ts` are generated by
  `Maintain Codegen Reverse`;
  `Source/Configuration/Route/Value/RoutePolicies.ts` is generated by
  `Maintain Codegen Route`.

---

## Runtime Limits ⚠️

| Limit                                                   | Behavior                                                                                                                                           |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| In-process crash                                        | Exits the [`Cocoon`][Cocoon] 🦋 process; [`Mountain`][Mountain] ⛰️ restarts it                                                                     |
| `Drive` delay                                           | Default `0` (`LatencyBudgets.DriveDefaultMs`); optional `LAND_DRIVE_DELAY_MS` override waited on `Clock`; readiness is the `Initialized` handshake |
| Activation                                              | Kind fixed at `0`; `autoStart` stays `false`                                                                                                       |
| Unmapped MainContext Relay                              | Records `Passthrough` and resolves `undefined`                                                                                                     |
| Stock-owned `AwaitRenderer` row without a renderer sink | Typed `NoRendererSink` error; never forwarded                                                                                                      |
| Unmapped reverse method                                 | Throws `gRPCError(NotFound, "Cocoon:Reverse:UnmappedRequest:<method>")` or the notification equivalent                                             |
| Handshake timeout                                       | Default 30000 ms; `RunPort` logs `[cocoon] Cocoon:Handshake:Timeout:<ms>ms` and closes the port                                                    |
| Renderer-reply wait                                     | `DefaultRendererReplyTimeoutMs` = 300000 ms; `OwnedReplyRetentionMs` = 600000 ms                                                                   |
| Debug `/execute`                                        | Runs indirect `eval` in the [`Cocoon`][Cocoon] 🦋 process with no timeout or isolation                                                             |
| Debug routes without hooks                              | `/extensions` and `/commands` return empty lists with `source: "unavailable"`                                                                      |
| Telemetry delivery                                      | Fire-and-forget; no batching, queue, retry, or exit flush                                                                                          |
| `Stdio` hosting                                         | One child process per host; no reconnect or back-pressure                                                                                          |
| [`Worker`][Worker] 🍩 hosting                           | No worker restart or reconnect; a worker crash closes the transport                                                                                |
| Exit gate coverage                                      | Covers the in-process path; `Child`, `Stdio`, and [`Worker`][Worker] 🍩 entries use their own termination budgets                                  |
| Storage flush                                           | Up to 1500 ms (`Storage.Flush` decision policy) before the exit gate calls the native exit                                                         |
| Run-scoped log                                          | Bounded by spdlog's non-rotating 30 MB file size; only `CocoonInProcess` installs the patch                                                        |
| `LAND_INIT_DATA_FILE` validation                        | JSON parsing and normalization; no deep validation of the payload                                                                                  |
| Reverse state                                           | Per dispatcher; a new connection starts with empty mirrors                                                                                         |
| Task provider handles                                   | Process-wide Relay capture remains the fallback for handles a dispatcher has not seen                                                              |
| `ProcessMountainRequest` cancellation                   | `CancelOperation` aborts the Cocoon-side wait; an already-issued ext-host RPC continues unless the token is in final argument position             |

---

## Verification and Build Gates 🧪

`pnpm run gate` runs `pnpm test`, `pnpm type-check`, and `pnpm smoke`.

| Gate       | Command                                                   | What it covers                                                                                            |
| ---------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Tests      | `pnpm test` (`vitest --run`)                              | `Test/**/*.test.ts` suites (46 files); sequential runner with 15 s timeouts in `vitest.config.ts`         |
| Type check | `pnpm type-check` (`tsc --noEmit -p tsconfig.check.json`) | `Source`                                                                                                  |
| Smoke      | `pnpm smoke` (`node Source/Smoke.mjs`)                    | Builds every content variant, load-checks outputs, runs route smokes, writes `Target/receipts/Build.json` |

`pnpm run test:protocol` runs the focused `Test/Protocol` suite.

The test suite covers the Maintain Codegen `MainThreadProtocol.ts` table and
classification, the deterministic MainContext receipt, tile rows, reverse route
tables and audit, Relay policy and local HTTP/2 integration, handshake and
socket selection, InitData, route policy parity, variants, reverse defaults and
lifecycle, reply routing, ownership and frame validation, boundary markers,
latency budgets, drop-file data, and runtime behavior.

> [!NOTE]
>
> `Source/Run.sh`, `Source/prepublishOnly.sh`, and `Source/Smoke.mjs` are the
> [`Cocoon`][Cocoon] 🦋 build and smoke scripts. [`Maintain`][Maintain] 💪🏻 owns
> the build/update/format CLI; `pnpm Run` invokes the development script, and
> `pnpm run gate` is the local verification entry point.

---

## Related Documentation 📖

- [README][README] - current shape, source map, and boundaries
- [Architecture][Architecture] - layer map and startup sequence
- [DeepDive][DeepDive] - module contracts and limits
- [Integration Reference][CocoonImplementationPlan] - historical
  [`Wind`][Wind] 🍃 and [`Mountain`][Mountain] ⛰️ integration reference
- [Source Reference][SourceRefactoringPlan] - module map and data flow
- [Source Conventions][RefactoringStrategy] - file, naming, and ownership rules
- [Batch and Ownership Map][RefactoringBatchPlan] - module groupings and change
  boundaries
- [VS Code Validation Checklist][VsCodeValidationChecklist] - parity checks
- [`Rest`][Rest] ⛱️ - compiled VS Code tree owner
- [`Mountain`][Mountain] ⛰️ - native host and process supervisor
- [`Vine`][Vine] 🌿 - gRPC contract
- [`Grove`][Grove] 🌳 - Rust/WASM extension host

---

**Project Maintainers:** Source Open
([Source/Open@Editor.Land](mailto:Source/Open@Editor.Land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues)

---

## Reference Links 🔗

[Air]:
	https://github.com/CodeEditorLand/Air/blob/Current/Documentation/GitHub/README.md
[Cache]:
	https://github.com/CodeEditorLand/Cache/blob/Current/Documentation/GitHub/README.md
[Cocoon]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/README.md
[Common]:
	https://github.com/CodeEditorLand/Common/blob/Current/Documentation/GitHub/README.md
[Echo]:
	https://github.com/CodeEditorLand/Echo/blob/Current/Documentation/GitHub/README.md
[Editor]: https://github.com/DependencyCodeEditorLand/Editor
[Exchange]:
	https://github.com/CodeEditorLand/Exchange/blob/Current/Documentation/GitHub/README.md
[Grove]:
	https://github.com/CodeEditorLand/Grove/blob/Current/Documentation/GitHub/README.md
[Land]: https://github.com/CodeEditorLand/Land
[Maintain]:
	https://github.com/CodeEditorLand/Maintain/blob/Current/Documentation/GitHub/README.md
[Mist]:
	https://github.com/CodeEditorLand/Mist/blob/Current/Documentation/GitHub/README.md
[Mountain]:
	https://github.com/CodeEditorLand/Mountain/blob/Current/Documentation/GitHub/README.md
[Rest]:
	https://github.com/CodeEditorLand/Rest/blob/Current/Documentation/GitHub/README.md
[SideCar]:
	https://github.com/CodeEditorLand/SideCar/blob/Current/Documentation/GitHub/README.md
[Sky]:
	https://github.com/CodeEditorLand/Sky/blob/Current/Documentation/GitHub/README.md
[Vine]:
	https://github.com/CodeEditorLand/Vine/blob/Current/Documentation/GitHub/README.md
[Water]: https://github.com/CodeEditorLand/Water
[Wind]:
	https://github.com/CodeEditorLand/Wind/blob/Current/Documentation/GitHub/README.md
[Worker]:
	https://github.com/CodeEditorLand/Worker/blob/Current/Documentation/GitHub/README.md
[README]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/README.md
[Architecture]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/Architecture.md
[CocoonImplementationPlan]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/CocoonImplementationPlan.md
[CocoonImplementationSummary]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/CocoonImplementationSummary.md
[DeepDive]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/DeepDive.md
[RefactoringBatchPlan]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/RefactoringBatchPlan.md
[RefactoringStrategy]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/RefactoringStrategy.md
[SourceRefactoringPlan]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/SourceRefactoringPlan.md
[VsCodeValidationChecklist]:
	https://github.com/CodeEditorLand/Cocoon/blob/Current/Documentation/GitHub/VsCodeValidationChecklist.md
