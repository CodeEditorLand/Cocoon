# [Cocoon][Cocoon] 🦋 Source Reference

This reference maps the [`Cocoon`][Cocoon] 🦋 source tree: where each module
lives, how data moves through the process and protocol boundaries, and what each
subsystem owns. It describes the current paths under `Source/` and the generated
boundaries that surround them.

---

## Table of Contents 📑

1. [Source Overview](#source-overview)
2. [Top-Level Module Map](#top-level-module-map)
3. [Protocol Module Map](#protocol-module-map)
4. [Data Flow](#data-flow)
5. [Subsystem Responsibilities](#subsystem-responsibilities)
6. [State and Lifecycle](#state-and-lifecycle)
7. [Generated and Authored Boundaries](#generated-and-authored-boundaries)
8. [Build and Test Map](#build-and-test-map)
9. [Related Documentation](#related-documentation)

---

## Source Overview 🗂️

`Source/` holds 980 TypeScript files: 975 authored and 5 generated. The tree has
ten top-level directories plus `Command.ts`, `Export.ts`, and three script entry
points. `Source/Protocol` is the largest subsystem at 828 files; it holds the
process and protocol boundaries that the rest of the tree composes.

```text
Source/
+-- Bootstrap/              process entry, hosting and transport selection
+-- Bridge/                 MainContext handler wiring
+-- Command/                typed no-renderer-sink command route policy
+-- Configuration/          route mirror, variants, bundle plan
+-- Debug/                  loopback inspection server
+-- Hooks/                  optional Telemetry, Debug, and DevLog hooks
+-- Protocol/               MainContext, Relay, Reply, Reverse, Drive, InitData, Handshake, Socket, Server, Rest, Tiles, Latency, EditorFlow, ReverseDefaults, RunLog, Ownership, Validation, Generated
+-- Services/               DevLog logger
+-- Telemetry/              OTLP configuration and span exporter
+-- Utility/                LandFix logger
+-- Command.ts              typed no-renderer-sink command route policy barrel
+-- Export.ts               export dialect and payload contracts
+-- Run.sh                  development compile-and-watch script
+-- prepublishOnly.sh       variant build script
+-- Smoke.mjs               variant, route, and receipt smoke script
```

| Attribute             | Value                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------- |
| Source language       | `TypeScript` on Node.js                                                                |
| Module entry pattern  | `<Module>.ts` barrel plus `<Module>/` implementation directory                         |
| Implementation export | One default export per implementation file                                             |
| Multi-export files    | Module barrels and `Source/Export.ts`                                                  |
| Entry scripts         | `Source/Bootstrap/Implementation/Cocoon/Main.ts`, `Source/Configuration/BundlePlan.ts` |
| Tests                 | 46 `*.test.ts` files under `Test/` and `Test/Protocol/`                                |
| Build output          | `Configuration/` (compiled configuration) and `Target/` (compiled and bundled source)  |

---

## Top-Level Module Map 🗺️

| Path                   | Files | Key modules                                                                                                                    | Responsibility                                                                                                                                                                |
| ---------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Source/Bootstrap`     | 35    | `Source/Bootstrap/Implementation/Cocoon/Main.ts`, `Hosting.ts`, `Child.ts`, `Worker.ts`, `Stdio.ts`, `Port.ts`, `Lifecycle.ts` | Process entry, hosting and transport selection, handshake port, child/worker/stdio entries, lifecycle helpers                                                                 |
| `Source/Bridge`        | 5     | `MainContext.ts`, `ModelProvider.ts`                                                                                           | `RegisterBridge` handler wiring for MainContext Relay and the model-endpoint provider contract                                                                                |
| `Source/Command`       | 3     | `HasNoRendererSinkPolicy.ts`, `NoRendererSinkRouteOf.ts`, `ResolveCommandRoutePolicy.ts`                                       | Typed no-renderer-sink command route policy rows                                                                                                                              |
| `Source/Configuration` | 57    | `Route.ts`, `Variants.ts`, `BundlePlan.ts`                                                                                     | Route policy mirror, build/hosting/transport variants, bundle plan                                                                                                            |
| `Source/Debug`         | 16    | `Server.ts`                                                                                                                    | Loopback inspection server and command hooks                                                                                                                                  |
| `Source/Hooks`         | 16    | `Enabled.ts`, `Telemetry.ts`, `Debug.ts`, `DevLog.ts`                                                                          | Optional hooks gated by `LAND_COCOON_HOOKS`                                                                                                                                   |
| `Source/Protocol`      | 828   | 15 top-level module barrels plus `Source/Protocol/Generated/`                                                                  | MainContext, Relay, Reply, Reverse, Drive, InitData, Handshake, Socket, Server, [`Rest`][Rest] ⛱️, Tiles, Latency, EditorFlow, ReverseDefaults, RunLog, Ownership, Validation |
| `Source/Services`      | 2     | `Source/Services/Dev/Log.ts`                                                                                                   | `[DEV:<TAG>]` diagnostic logger                                                                                                                                               |
| `Source/Telemetry`     | 15    | `Configuration.ts`, `OTLPBridge.ts`                                                                                            | OTLP configuration and fire-and-forget span export                                                                                                                            |
| `Source/Utility`       | 1     | `Source/Utility/Land/Fix/Log.ts`                                                                                               | `[LandFix:<Tag>]` structured logger                                                                                                                                           |
| `Source/Command.ts`    | 1     | -                                                                                                                              | Typed no-renderer-sink command route policy barrel                                                                                                                            |
| `Source/Export.ts`     | 1     | -                                                                                                                              | Export dialect and payload contracts scanned by [`Exchange`][Exchange] 🔁                                                                                                     |

> [!NOTE]
>
> `Source/Protocol` counts include the five files under
> `Source/Protocol/Generated`. Excluding generated files, `Source/` holds 975
> authored TypeScript files.

### Entry scripts and modules

- `Source/Bootstrap/Implementation/Cocoon/Main.ts` is the composition root. It
  has no exports, uses top-level `await`, and is the entry for the `Main` and
  `Source` variants.
- `Source/Bootstrap/Implementation/Cocoon/Child.ts` is the entry for the `Child`
  variant; `Source/Bridge/MainContext.ts` is the entry for `Bridge`;
  `Source/Hooks/Telemetry.ts` is the entry for `Hooks`.
- `Source/Configuration/BundlePlan.ts` is a Node entry script invoked by
  `Source/prepublishOnly.sh` to write the define and target files for
  `Rest Bundle`.
- `Source/Run.sh`, `Source/prepublishOnly.sh`, and `Source/Smoke.mjs` are the
  [`Cocoon`][Cocoon] 🦋 build and smoke scripts. [`Maintain`][Maintain] 💪🏻 owns
  the build/update/format CLI.

---

## Protocol Module Map 🔌

`Source/Protocol` has 15 top-level barrels, 18 implementation directories
(including `Generated/`), and each barrel re-exports the public surface of its
directory.

| Module                       | Files | Key exports                                                                                                                                               | Responsibility                                                                                           |
| ---------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `Drive.ts`                   | 11    | `Drive`, `DriveCalls`, `DeltaCalls`, `ConfigurationData`, `ConfigurationInspect`, `ApplyConfigurationChange`, `ExtensionDelta`, `ApplyExtensionDelta`     | Startup and runtime calls into `ExtHostWorkspace`, `ExtHostConfiguration`, and `ExtHostExtensionService` |
| `EditorFlow.ts`              | 69    | `CreateEditorFlowState`, `EditorFlowStateOf`, `ResolveEditorIDForURI`, `BuildEditorFlowRoutes`                                                            | Per-dispatcher document, editor, selection, and tab mirror with explicit transitions                     |
| `Handshake.ts`               | 6     | `CreateHandshake`, `DefaultHandshakeTimeoutMs`, `Phase`, `HandshakeHooks`                                                                                 | `wait-ready` -> `wait-initialized` -> `rpc` state machine                                                |
| `InitData.ts`                | 22    | `BuildInitData`, `NormalizeInitData`, `ScanExtensions`, `ReadInitDataFile`, `VerifyCommit`, `VerifyPackaging`, `ResolveProduct`, language and URI helpers | InitData construction, normalization, and product verification                                           |
| `Latency.ts`                 | 2     | `LatencyBudgets`, `Measure`                                                                                                                               | Declared latency budgets and wall-clock measurement                                                      |
| `MainContext.ts`             | 23    | `Classify`, `RegisterMainContext`, `NativeHandlers`, `Generated`, `NewLedger`, `Snapshot`, `SetExtensionSnapshot`, `ExtensionDescriptionOf`               | MainContext classification, native bootstrap replies, handler registration, and ledger                   |
| `Ownership/`                 | 3     | `SurfaceDescriptorOwnership`, `ExtHostFrameOwnership`, `MainThreadEffect`                                                                                 | Generated-contract ownership projections                                                                 |
| `Relay.ts`                   | 64    | `CreateRelay`, `RelayAddress`, `RelayMethod`, `RelayParameters`, codec, capture, and queue helpers                                                        | Route-aware gRPC transport to [`Mountain`][Mountain] ⛰️ and binary payload handling                      |
| `Reply.ts`                   | 28    | `ResolveReplyDisposition`, `BeginExtHostRequest`, `AwaitRendererReply`, `RouteExtHostFrame`, `ReplyRoutingSnapshot`, `ReplyEnvelope`                      | Typed reply routing: reply disposition, renderer-reply tracking, and ext-host frame routing              |
| `Rest.ts`                    | 2     | `Entry`, `ResolveOut`                                                                                                                                     | [`Rest`][Rest] ⛱️ output resolution and required extension-host entry                                    |
| `Reverse.ts`                 | 464   | `CreateReverse`, `DispatchRequest`, `DispatchNotification`, `ReverseRequests`, `ReverseNotifications`                                                     | Reverse dispatch from Mountain/Sky methods onto `ExtHostContext` proxies                                 |
| `ReverseDefaults.ts`         | 24    | `LoadBridgeRuntime`, buffer helpers, `SendExtensionHostTerminate`, lifecycle helpers, `WaitForExtensionHostStorageFlush`                                  | Buffer conversion, terminate-frame send, lifecycle cell, and storage-call tracking                       |
| `RunLog.ts`                  | 8     | `ResolveLogsDirectory`, `CreateRunIdentity`, `BuildRunHeader`, `PrepareRunLog`, `RewriteExthostLoggerResource`, `InstallRunScopedExtensionHostLog`        | Run-scoped extension-host log segmentation                                                               |
| `Server.ts`                  | 53    | `Start`, `Stop`, `SetMountainHandlers`, `AttachExtHost`, `DetachExtHost`, `SendToExtHost`, `gRPCError`, `gRPCStatus`                                      | [`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC server, authentication, cancellation, and ext-host sink     |
| `Socket.ts`                  | 8     | `TransportPlan`, `SocketSource`, `Listen`, `Inherited`, `PipePath`                                                                                        | Named pipe or Unix socket listener, inherited descriptor, and transport plan                             |
| `Tiles.ts`                   | 13    | `CocoonTiles`, `InitDataDefaults`, `Known`, `Handle`, `Evidence_Of`, `Evidence_Errors`, `Path_Errors`                                                     | Tile registry, evidence checks, and InitData default projection                                          |
| `Validation/`                | 8     | `ValidateExtHostFrame`, `EncodeExtHostFrame`, `ValidatedExtHostFrame`, `CreateFrameQuarantine`, `QuarantineExtHostFrame`, `FrameLimit`                    | Raw ext-host frame validation, encoding, and quarantine                                                  |
| `Source/Protocol/Generated/` | 5     | `ReversePolicy.ts` (policy + `RouteFacts`), `ReverseRoutes.ts`, `ReverseProtocol.ts`, `ReverseAdapters.ts`, `MainThreadProtocol.ts` (generated)           | Authored reverse-route policy, parity facts, and generated route and protocol tables                     |

> [!NOTE]
>
> `Reverse.ts` is the largest module at 464 files. Its directory groups routes
> by domain under `Source/Protocol/Reverse/`: Activate, Comments, Configuration,
> Contract, Core, CustomEditor, Debug, Diagnostics, Documents, Editor,
> FileSystem, Inset, Language, LanguageModel, LowFrequency, MCP, Notebook,
> Power, Provider, QuickInput, Route, SCM, Search, Task, TaskFlow, Terminal,
> Testing, Tree, URIOpener, Webview, Window, Wiring, Workbench, and Workspace.

---

## Data Flow 🔄

### Startup flow

1. `Source/Bootstrap/Implementation/Cocoon/Main.ts` calls `HostingPlan()` from
   `Source/Bootstrap/Implementation/Cocoon/Hosting.ts`.
2. `ResolveOut()` in `Source/Protocol/Rest.ts` returns the first
   [`Rest`][Rest] ⛱️ output containing the `extensionHostProcess.js` entry.
3. `BuildInitData(Out)` in `Source/Protocol/InitData.ts` reads
   `LAND_INIT_DATA_FILE` when present or synthesizes the payload, then
   `VerifyCommit` and `VerifyPackaging` validate the product and packaging.
4. `Source/Protocol/Socket.ts` selects and opens the transport. For `Pipe` and
   `Bridge`, `Listen` creates the listener; for `InheritedSocket`, `Inherited`
   wraps the inherited descriptor.
5. `StartServer()` in `Source/Protocol/Server.ts` starts the
   [`Cocoon`][Cocoon] 🦋 [`Vine`][Vine] 🌿 gRPC server on
   `127.0.0.1:${COCOON_GRPC_PORT || 50052}` for the listener path.
6. `RunPort()` in `Source/Bootstrap/Implementation/Cocoon/Port.ts` runs
   `CreateHandshake` over the accepted connection. `Ready` sends InitData;
   `Initialized` creates `RPCProtocol` and calls `StartHost`.
7. `StartHost` resets Relay state and the lifecycle cell, registers MainContext
   handlers through `RegisterBridge`, creates the reverse dispatcher with
   `CreateReverse`, and starts `Drive`.
8. `Main.ts` sets the extension-host environment and imports [`Rest`][Rest] ⛱️'s
   `extensionHostProcess.js` in-process.

```mermaid
graph LR
    MAIN["Bootstrap/Cocoon/Main.ts"] --> REST["Protocol/Rest.ts"]
    MAIN --> INIT["Protocol/InitData.ts"]
    MAIN --> SOCKET["Protocol/Socket.ts"]
    MAIN --> SERVER["Protocol/Server.ts"]
    MAIN --> PORT["Bootstrap/Cocoon/Port.ts"]
    PORT --> HANDSHAKE["Protocol/Handshake.ts"]
    PORT --> BRIDGE["Bridge/MainContext.ts"]
    PORT --> REVERSE["Protocol/Reverse.ts"]
    PORT --> DRIVE["Protocol/Drive.ts"]
    BRIDGE --> MAINCONTEXT["Protocol/MainContext.ts"]
    BRIDGE --> RELAY["Protocol/Relay.ts"]
```

### MainContext call flow

1. [`Rest`][Rest] ⛱️'s extension host calls a `MainThread*Shape` method over
   `RPCProtocol`.
2. `Source/Protocol/MainContext.ts` classifies the method with `Classify`.
3. `Native` runs one of the six `NativeHandlers`; `Relay` calls the hook from
   `Source/Protocol/Relay.ts` `CreateRelay`; `Upstream` and `Discard` record a
   reason and resolve `undefined`.
4. `Source/Protocol/Relay.ts` applies the route policy from
   `Source/Configuration/Route.ts`, POSTs
   `/Vine.CocoonService/ProcessMountainRequest` to [`Mountain`][Mountain] ⛰️,
   and returns the JSON `Result`.
5. The ledger records the kind and reason. `Snapshot(Ledger)` is exposed on the
   debug `/health` route at `bridge.MainContext`.

```mermaid
sequenceDiagram
    participant EH as Rest extension host
    participant MC as Protocol/MainContext
    participant Relay as Protocol/Relay
    participant Mountain as Mountain

    EH->>MC: MainThread*Shape/$method
    MC->>MC: Classify
    alt Native
        MC-->>EH: bootstrap reply
    else Relay
        MC->>Relay: Relay hook
        Relay->>Mountain: POST /Vine.CocoonService/ProcessMountainRequest
        Mountain-->>Relay: GenericResponse.Result
        Relay-->>MC: result
        MC-->>EH: result
    else Unmapped
        MC-->>EH: undefined + Passthrough reason
    end
```

### Reverse call flow

1. [`Mountain`][Mountain] ⛰️ or [`Sky`][Sky] 🌌 calls
   `/Vine.CocoonService/ProcessMountainRequest` or
   `/Vine.CocoonService/SendMountainNotification` on the [`Cocoon`][Cocoon] 🦋
   server.
2. `Source/Protocol/Server.ts` decodes the method and parameters and forwards
   them to the reverse dispatcher created by `Source/Protocol/Reverse.ts`
   `CreateReverse`.
3. `DispatchRequest` looks up `ReverseRequests[Method]`; `DispatchNotification`
   looks up `ReverseNotifications[Method]`.
4. The route calls the matching `ExtHostContext` proxy on [`Rest`][Rest] ⛱️'s
   extension host.
5. The result is serialized to JSON and returned in `GenericResponse.Result`.

Unmapped methods answer `Cocoon:Reverse:UnmappedRequest:<method>` or
`Cocoon:Reverse:UnmappedNotification:<method>`. Before the handshake, the same
handlers answer `Cocoon:Server:UnmappedRequest:<method>` or
`Cocoon:Server:UnmappedNotification:<method>`.

### Editor flow

`Source/Protocol/EditorFlow.ts` keeps one full-state mirror per dispatcher:
documents, editors keyed by id, visible editors, active editor, and tab
groups/tabs. Reverse routes feed the mirror; the mirror emits the vanilla
`ExtHostDocumentsAndEditors`, `ExtHostEditors`, and `ExtHostEditorTabs` deltas.

- Document and editor transitions: `DocumentOpened` -> `EditorAttached` ->
  `Active` -> `PropertiesChanged` -> `EditorDetached`.
- Document metadata transitions: `DocumentOpen` -> `LanguageChanged` /
  `ReadonlyChanged` / `EncodingChanged` / `DirtyChanged` -> `DocumentClosed`.
- An editor is announced before properties, position, or diff events reach
  `ExtHostEditors`.
- Removing a document detaches its editors in the same delta and clears a
  removed active editor with `newActiveEditor: null`.

### Telemetry and logging flow

| Flow      | Entry                            | Intermediate                                                          | Exit                                                                       |
| --------- | -------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Telemetry | `Source/Hooks/Telemetry.ts`      | `Source/Telemetry/Configuration.ts`, `Source/Telemetry/OTLPBridge.ts` | POST to `<Pipe>/v1/traces`; disabled when `Emit` is false or in production |
| DevLog    | `Source/Hooks/DevLog.ts`         | `Source/Services/Dev/Log.ts`                                          | `[DEV:<TAG>]` on stdout when `Trace` enables the tag                       |
| Debug     | `Source/Hooks/Debug.ts`          | `Source/Debug/Server.ts`                                              | Loopback HTTP inspection routes on `DebugServerPortCocoon`                 |
| LandFix   | `Source/Utility/Land/Fix/Log.ts` | -                                                                     | `[LandFix:<Tag>]` on stdout or stderr when `Mend` enables it               |

### Build flow

1. `Source/prepublishOnly.sh` validates `LAND_COCOON_VARIANT` and
   `LAND_COCOON_BUILD`.
2. `Rest Compile` builds `Source/Configuration` into `Configuration/`.
3. `node Configuration/BundlePlan.js` computes the define and target files from
   `Configuration/Variants.js` and `Configuration/Route.js`.
4. `Rest Compile` builds `Source` into `Target/`.
5. `Rest Bundle` bundles the selected entry (`Main`, `Child`, `Bridge`, or
   `Hooks`) into `Target/`.
6. `Source/Smoke.mjs` builds every variant, load-checks outputs, runs the route
   smokes, and writes `Target/receipts/Build.json`.

---

## Subsystem Responsibilities 🧩

### Bootstrap

`Source/Bootstrap` owns process startup and hosting. `Main.ts` composes the
protocol boundaries; `Hosting.ts` selects the hosting row; `Child.ts`,
`Worker.ts`, and `Stdio.ts` are the explicit non-default hosting entries;
`Port.ts` runs the shared handshake; `Lifecycle.ts` supplies exit-code naming,
the 5000 ms termination budget, parent-liveness watching, reconnection grace,
and child termination helpers.

### Bridge

`Source/Bridge` owns the MainContext handler wiring. `RegisterBridge` calls
`RegisterMainContext` with the generated classification and the Relay hook. It
does not classify methods, open transport, or keep state.

### Configuration

`Source/Configuration` owns the route mirror, variant selection, and bundle
plan. `Route.ts` mirrors [`Vine`][Vine] 🌿's route record and policy;
`Variants.ts` maps content variants, hosting rows, and transport rows;
`BundlePlan.ts` writes the define and target files that `Rest Bundle` reads.

### Protocol

`Source/Protocol` owns the boundaries:

- **MainContext** classifies every method, runs the six native bootstrap
  replies, records a ledger, and exposes a snapshot.
- **Relay** applies route policy and transports `Relay` calls to
  [`Mountain`][Mountain] ⛰️.
- **Server** receives [`Mountain`][Mountain] ⛰️'s reverse requests and
  notifications, validates the token, handles cancellation, and relays ext-host
  frames.
- **Reverse** maps `cocoon:notify` and `cocoon:request` methods onto
  `ExtHostContext` proxies with per-dispatcher state.
- **Drive** initializes workspace, configuration, and extension service at
  startup.
- **InitData** builds and normalizes the handshake payload.
- **Handshake** and **Socket** own the handshake state machine and transport
  selection.
- [**Rest**][Rest] ⛱️ resolves the compiled extension host.
- **Tiles** declares the tile registry and InitData defaults.
- **Latency** declares budgets and measures elapsed time.
- **EditorFlow** owns the editor, selection, and tab mirror.
- **ReverseDefaults** owns buffer conversion, the terminate frame, the lifecycle
  cell, and storage-call tracking.
- **Reply** owns reply disposition, renderer-reply tracking, and ext-host frame
  routing.
- **RunLog** owns run-scoped extension-host log segmentation.
- **Ownership** projects the generated ownership contracts (surface descriptor,
  ext-host frame ownership, MainThread effect).
- **Validation** validates, encodes, and quarantines raw ext-host frames.

### Debug

`Source/Debug` owns the loopback inspection server. It starts only when
`DebugServer` selects `cocoon` or `both`, binds `127.0.0.1` on
`DebugServerPortCocoon` (default `9934`, `0` = ephemeral), and serves `/health`,
`/layers`, `/extensions`, `/commands`, `/processes`, `/execute`, and `/command`.
`Ready()` resolves the bound port; `Stop()` resolves after close.

### Hooks

`Source/Hooks` owns the optional hook switch. `HooksEnabled(Name)` reads
`LAND_COCOON_HOOKS`; `Telemetry.ts`, `Debug.ts`, and `DevLog.ts` forward to
their underlying modules only when enabled. Each underlying module keeps its own
environment gate.

### Telemetry

`Source/Telemetry` owns OTLP configuration and export. `Configuration.ts` reads
`Pipe`, `Emit`, and `Capture`; `OTLPBridge.ts` POSTs one `resourceSpans` payload
to `<Pipe>/v1/traces` with a 200 ms timeout, disables export on the first
failure, and never retries. `Emit` is true only when `Emit && Capture` and
`NODE_ENV !== "production"`.

### Services and Utility

`Source/Services/Dev/Log.ts` owns `[DEV:<TAG>]` output.
`Source/Utility/Land/Fix/Log.ts` owns `[LandFix:<Tag>]` output with `Mend` modes
and once-only variants. They are separate loggers: `Trace` controls DevLog tags;
`Mend` controls LandFix mode and allowlist.

### Export and Test

`Source/Export.ts` declares the export dialect and payload contracts scanned by
[`Exchange`][Exchange] 🔁. `Test` owns the gates and fixtures;
`Test/Fixtures/Rest` holds minimal [`Rest`][Rest] ⛱️ fixtures and is not a real
[`Rest`][Rest] ⛱️ output.

---

## State and Lifecycle 🔁

| State                  | Scope      | Owner                                | Reset or transition                                                                                                                           |
| ---------------------- | ---------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| MainContext ledger     | Process    | `Source/Protocol/MainContext.ts`     | Created by `NewLedger`; records per-kind counts, per-surface rows, and reasons                                                                |
| Reverse mirrors        | Dispatcher | `Source/Protocol/Reverse.ts`         | Created by `CreateReverse`; configuration, workspace, editor, terminal, task, webview, and quick-input state                                  |
| Relay capture          | Process    | `Source/Protocol/Relay.ts`           | Reset by `ResetRelayState` at `StartHost` and on port close                                                                                   |
| Lifecycle cell         | Process    | `Source/Protocol/ReverseDefaults.ts` | Reset by `ResetExtensionHostLifecycle`; `Running -> ShutdownRequested` or `Reloading -> Deactivating -> Flushed -> Exited`, plus `Reattached` |
| Extension snapshot     | Process    | `Source/Protocol/MainContext.ts`     | Seeded by `SetExtensionSnapshot` from `InitData.extensions` before `Drive` calls                                                              |
| Storage calls          | Process    | `Source/Protocol/ReverseDefaults.ts` | Counted by `TrackExtensionHostStorageCall`; awaited by the exit gate                                                                          |
| Debug server state     | Process    | `Source/Debug/Server.ts`             | Started and stopped explicitly; `Ready()` resolves the bound port                                                                             |
| Telemetry availability | Process    | `Source/Telemetry/OTLPBridge.ts`     | Starts from `Configuration.Emit`; disabled for the process on the first failure                                                               |

The lifecycle cell is process-wide and observes one extension host at a time. A
new protocol session resets it to `Running`. `Reattached` records a session
attached after `Exited`; the vanilla extension host calls `process.exit` after
deactivation, so [`Mountain`][Mountain] ⛰️ reports the post-reload session.

The exit gate in `Main.ts` covers the in-process `CocoonInProcess` path. It
wraps `process.exit` before [`Rest`][Rest] ⛱️'s extension host is imported,
waits up to 1500 ms for tracked storage RPCs to settle, marks `Flushed` and
`Exited`, and then calls the native exit. A non-terminate exit bypasses the
gate.

---

## Generated and Authored Boundaries 🧾

| File                                                                                 | Owner                                                | Kind         | Change process                                                                              |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------- |
| `Source/Protocol/Generated/MainThreadProtocol.ts`                                    | [`Maintain`][Maintain] 💪🏻 Codegen MainThreadProtocol | Generated    | Regenerate from Rest protocol facts and the typed Maintain policy; do not hand-edit         |
| `Source/Protocol/Generated/ReverseProtocol.ts`                                       | [`Maintain`][Maintain] 💪🏻 Codegen Reverse            | Generated    | Regenerate from the Rest protocol facts; do not hand-edit                                   |
| `Source/Protocol/Generated/ReverseAdapters.ts`                                       | [`Maintain`][Maintain] 💪🏻 Codegen Reverse            | Generated    | Regenerate from the derived reverse route rows; do not hand-edit                            |
| `Source/Protocol/Generated/ReversePolicy.ts`                                         | [`Cocoon`][Cocoon] 🦋                                | Authored     | Edit the policy, then run `Maintain Codegen Reverse`                                        |
| `Source/Protocol/Generated/ReverseRoutes.ts`                                         | [`Maintain`][Maintain] 💪🏻 Codegen Reverse            | Generated    | Regenerate from the policy, [`Rest`][Rest] ⛱️ protocol facts, and Mountain/Vine sender scan |
| `Configuration/Route.js`, `Configuration/Variants.js`, `Configuration/BundlePlan.js` | [`Rest`][Rest] ⛱️ Compile                            | Compiled     | Build from `Source/Configuration`; do not hand-edit                                         |
| `Target/**`                                                                          | [`Rest`][Rest] ⛱️ Compile and [`Rest`][Rest] Bundle  | Build output | Produced by `Source/prepublishOnly.sh`; not source                                          |

`Source/Protocol/Generated/MainThreadProtocol.ts` (Maintain Codegen
`MainThreadProtocol`, the owner of the Cocoon table) reports 89 shape rows over
86 shapes, 565 methods, 565 `Relay` rows, 0 `Upstream` rows, and a digest over
the canonical method rows. `Source/Protocol/MainContext/Inventory.ts` derives
the MainContext inventory from that table; `Classify.ts` reads it through
`Find_Method`.

`Source/Protocol/Generated/ReversePolicy.ts` holds the authored route key
groups, bindings, kind overrides, and audit tables, plus the generated
`RouteFacts` parity output. The generated `ReverseRoutes.ts` is the route
output; the runtime tables in `Source/Protocol/Reverse/Route/Value/` are keyed
by method name and carry the proxy targets.

---

## Build and Test Map 🛠️

| Entry                         | Type         | Output or result                                                                                          |
| ----------------------------- | ------------ | --------------------------------------------------------------------------------------------------------- |
| `Source/Run.sh`               | Shell script | Compiles `Source/Configuration` to `Configuration/`, then `Rest Watch` over `Source` into `Target/`       |
| `Source/prepublishOnly.sh`    | Shell script | Compiles configuration and source, then bundles the selected content variant into `Target/`               |
| `Source/Smoke.mjs`            | Node script  | Builds every content variant, load-checks outputs, runs route smokes, writes `Target/receipts/Build.json` |
| `Configuration/BundlePlan.js` | Node entry   | Writes the define and target files consumed by `Rest Bundle`                                              |
| `vitest.config.ts`            | Test config  | Sequential runner over `Test/**/*.test.ts` with 15 s timeouts                                             |
| `tsconfig.check.json`         | Type config  | `tsc --noEmit` over `Source`, `Test`, and `Configuration/Generated`                                       |

| Gate       | Command                                                   | Covers                                                                                                        |
| ---------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Tests      | `pnpm test` (`vitest --run`)                              | 46 test files under `Test/` and `Test/Protocol/`                                                              |
| Type check | `pnpm type-check` (`tsc --noEmit -p tsconfig.check.json`) | `Source`, `Test`, `Configuration/Generated`                                                                   |
| Smoke      | `pnpm smoke` (`node Source/Smoke.mjs`)                    | Every content variant, load checks, route smokes R1/R2/R3/R4/R5/R10/R30/R31/R33, `Target/receipts/Build.json` |
| Full gate  | `pnpm run gate`                                           | Tests, type check, and smoke in order                                                                         |

The test suite is split by boundary: `MainContext`, `MainContextReceipt`,
`MainContextReplyRouting`, `Tiles`, and `Reverse` cover protocol classification
and dispatch; `Relay`, `RelayFlow`, and `RelayIntegration` cover transport;
`Handshake` and `Socket` cover startup; `InitData`, `RouteParity`, and
`Variants` cover configuration; `ReverseDefaults` covers lifecycle and buffers;
`Protocol/ValidateExtHostFrame`, `Protocol/ReverseRoutes`, and
`Protocol/ReverseAdapters` cover the frame and route tables; `Latency`,
`DropFileData`, `Boundary`, `Markers`, `RunLog`, and `Runtime` cover the
remaining contracts.

---

## Related Documentation 📖

- [README][README] - current shape, source map, and boundaries
- [Architecture][Architecture] - layer map and startup sequence
- [DeepDive][DeepDive] - module contracts and limits
- [Integration Reference][CocoonImplementationPlan] - historical
  [`Wind`][Wind] 🍃 and [Mountain][Mountain] ⛰️ integration reference
- [Implementation Summary][CocoonImplementationSummary] - subsystem map and
  capabilities
- [Source Conventions][RefactoringStrategy] - file, naming, and ownership rules
- [Batch and Ownership Map][RefactoringBatchPlan] - module groupings and change
  boundaries
- [VS Code Validation Checklist][VsCodeValidationChecklist] - parity checks
- [`Rest`][Rest] ⛱️ - compiled VS Code tree owner
- [Mountain][Mountain] ⛰️ - native host and process supervisor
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
