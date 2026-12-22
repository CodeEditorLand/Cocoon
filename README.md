# **Cocoon**

<table>
	<tr>
		<td>
			<a href="https://GitHub.Com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/last-commit/CodeEditorLand/Cocoon?label=Update&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Update" title="Update" />
				</picture>
			</a>
			<br />
			<a href="https://GitHub.Com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/issues/CodeEditorLand/Cocoon?label=Issue&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/issues/CodeEditorLand/Cocoon?label=Issue&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/issues/CodeEditorLand/Cocoon?label=Issue&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Issue" title="Issue" />
				</picture>
			</a>
		</td>
		<td>
			<a href="https://github.com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/stars/CodeEditorLand/Cocoon?style=flat&label=Star&logo=github&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/stars/CodeEditorLand/Cocoon?style=flat&label=Star&logo=github&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/stars/CodeEditorLand/Cocoon?style=flat&label=Star&logo=github&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Star" title="Star" />
				</picture>
			</a>
			<br />
			<a href="https://GitHub.Com/CodeEditorLand/Cocoon" target="_blank">
				<picture>
					<source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=black&labelColor=black&logoColor=white&logoWidth=0" />
					<source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=white&labelColor=white&logoColor=black&logoWidth=0" />
					<img src="https://img.shields.io/github/downloads/CodeEditorLand/Cocoon/total?label=Download&color=black&labelColor=black&logoColor=white&logoWidth=0" alt="Download" title="Download" />
				</picture>
			</a>
		</td>
	</tr>
</table>

The `Node.js` Vanilla Extension Host for Land 🏞️

> **Mountain needs to run `VS Code`'s real extension host, but the host expects
> `VS Code`'s own IPC bootstrap, initialization data and main-thread RPC
> handlers. Without that plumbing it cannot start on its own.**

_"Import the real extension host in-process, speak its `RPCProtocol` handshake,
and let the workbench do the rest."_

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](https://github.com/CodeEditorLand/Cocoon/tree/Current/LICENSE)
[![Node.js Version](https://img.shields.io/badge/Node.js-24.22.3+-blue.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM-blue.svg)](https://www.typescriptlang.org/)
[![Rolldown](https://img.shields.io/badge/Rolldown-1.5.1-yellow.svg)](https://rolldown.rs/)

**[@codeeditorland/cocoon](https://www.npmjs.com/package/@codeeditorland/cocoon)** 📦

---

## Overview 📋

**Cocoon** is the `Node.js` extension host for the **Land** 🏞️ Code Editor. It
does not reimplement the `VS Code` extension API; it hosts the vanilla extension
host compiled by **Rest** 🌊
(`out/vs/workbench/api/node/extensionHostProcess.js`) in the same process and
speaks the vanilla `RPCProtocol` / `MainContext` protocol with it. The entry
sets `_VSCODE_FILE_ROOT` and imports the compiled extension host directly.

Cocoon resolves the Rest output (`LAND_VSCODE_OUT`,
`@codeeditorland/rest/Target/Microsoft/VSCode/out`, or sibling `Rest/` /
`Static/Application` paths), builds initialization data from `product.json` and
installed extension manifests, opens a loopback Unix socket (or `Windows` named
pipe), sets `VSCODE_EXTHOST_IPC_HOOK` and `VSCODE_PARENT_PID`, and drives the
handshake: `Ready` → `InitData` → `Initialized` → `RPCProtocol`, then
`$initializeWorkspace`, `$initializeConfiguration`, `$startExtensionHost` and
`$activateByEvent`. There is no parent/child respawn; Cocoon is the sole
extension host process.

**Cocoon is engineered to:**

1. **Host the Real Extension Host** - Import Rest's compiled
   `extensionHostProcess.js` in-process instead of reimplementing the API
   surface or spawning a second Node process.
2. **Speak the Vanilla Protocol** - Load `PersistentProtocol`, `NodeSocket`,
   `RPCProtocol`, `MainContext` and `ExtHostContext` from the Rest output and
   complete the stock handshake.
3. **Synthesize Initialization Data** - Scan `product.json` and extension
   directories (`LAND_EXTENSION_DIRS`) to build the `InitData` the host expects.
4. **Expose Runtime Introspection** - Optional loopback `DebugServer` (`:9934`)
   and tagged/dev logging for diagnosing the sidecar.
5. **Keep Telemetry and Builds Lean** - `PostHog` is decommissioned; telemetry
   is dev-only and opt-in (`OTLP` for research and local development), with an
   `esbuild` pipeline and a self-contained bootstrap bundle.

---

## Plane and ownership 🧭

- **Plane: Product** (host of the vanilla VS Code extension host;
  Rest-compiled).
- **Owner:** Cocoon conversion conversation; protocol bridge boundaries under
  `Source/Protocol/`.
- **May read:** observed/classified `RouteState` rows, generated contracts,
  receipts; Water `Target/{Protocol,Coverage,Policy}.json` at test-gate time
  only (`Test/`).
- **May write:** `Source/**`, `Test/**`, authored `Configuration/**` build
  config.
- **Never:** research `Keys`/driver artifacts, `Research/**`, Water crate
  dependencies, local classification ledgers.
- **Gates:** `pnpm test` (15 files / 100 tests: `Test/MainContext.test.ts`,
  `Test/InitData.test.ts`, `Test/Handshake.test.ts`, `Test/Socket.test.ts`,
  `Test/Relay.test.ts`, `Test/RelayIntegration.test.ts`,
  `Test/RouteParity.test.ts`, `Test/Latency.test.ts`, `Test/Variants.test.ts`,
  `Test/Boundary.test.ts`, `Test/RouteState.test.ts`, `Test/Observed.test.ts`,
  `Test/Tiles.test.ts`, `Test/Runtime.test.ts`, `Test/ESBuildConfig.test.ts`;
  `vitest.config.ts` runs files sequentially with a 15 s timeout) and
  `tsc --noEmit -p tsconfig.check.json`; standards `Cocoon-Bridge` and Codebase
  Boundary.

## Key Features 🦋

**Single-Process Sidecar** - `Source/Bootstrap/Implementation/Cocoon/Main.ts` is
the composition root over
`Source/Protocol/{Rest,InitData,Socket,Handshake,MainContext,Drive}.ts`: it
resolves the Rest output, builds `InitData`, opens a private socket, runs the
`Ready` -> `Initialized` -> RPC handshake, sets `VSCODE_EXTHOST_IPC_HOOK` and
imports `vs/workbench/api/node/extensionHostProcess.js` in the same process.
There is no child spawn and no parent/child relay.

**Vanilla Protocol Bridge** - The parent loads `PersistentProtocol`,
`NodeSocket`, `VSBuffer`, `RPCProtocol`, `MainContext` and `ExtHostContext` from
the Rest output. `RegisterMainHandlers` delegates to
`Source/Protocol/MainContext.ts`: `RegisterMainContext` registers a proxy for
every `MainContext` identifier and resolves every method through `Classify` -
six `Native` bootstrap replies (`$getInitialState`, `$getTools`, `$getCommands`,
`$getExtension`, `$asBrowserUri`, `$logExtensionHostMessage`, an authored
override on top of the generated table), then the Water Emit generated
`Configuration/Generated/MainContext.ts` row kind (`Relay` when the method pair
is observed in Water `Harness/Events.json` with
`observed:Harness/Events.json:<Surface>/$<m>` evidence; the refreshed table
currently has 0 observed method pairs because Water `Harness/Events.json` is
shape-only - 89 shape events, 0 method ports - so all 565 rows are `Upstream`
and the six native overrides leave 6 `Native`, 0 `Relay`, 559 `Upstream`; when
Water records method pairs the generator marks them `Relay`), and an explicit
`Discard` with a `Cocoon:MainContext:Unknown:<surface>/$<method>` reason for an
undeclared method (no silent default; calls and per-kind counts are recorded in
the `Ledger`). `Relay` calls forward through `Source/Protocol/Relay.ts`
`CreateRelay()` (wired in `Main.ts` via `Bridge/MainContext.ts`): a route-aware
HTTP/2 gRPC call to Mountain's `Vine.CocoonService/ProcessMountainRequest` with
the `x-vine-auth-token` metadata from `VINE_AUTH_TOKEN` (address from
`MOUNTAIN_GRPC_HOST`/`MOUNTAIN_GRPC_PORT` or `LAND_MOUNTAIN_GRPC`). The route
record (`LandRoute`/`LandProfile`/`LandShell`/`LandWorkbench`/
`LandExtensionHost`/`LandTransport`/`LandCompile`) selects the same policy table
as Vine `Configuration/Source/Route.rs` (all 75 `ROUTES` rows R1-R43 +
presets/profile names, 37 `PROFILES` = 35 Vine rows + Mountain's
`oxc-bundle`/`swc-bundle`, 13 `OVERLAYS` mirrored; `LandProfile` maps through
`PROFILES`, `LandRoute` wins) and the 17 canonical Mountain presets + branches
(`ServerBranch`, `SpawnsCocoon`, `UsesShims`, `UsesLocalhost`,
`UsesChannelServer`, `OpensWindow`) mirror Mountain `Route.rs`: `Disabled`
rejects `Relay:Policy:Disabled:<route>`; `Loopback`/`Bridge` refuse non-loopback
before a socket and require the token; `Remote` allows non-loopback but requires
`MOUNTAIN_ENABLE_TLS` and a readable `MOUNTAIN_TLS_CA`
(`rejectUnauthorized: true`). A Mountain `RPCError` frame, non-zero
`grpc-status`, connect error or timeout rejects with an explicit
`Relay:<kind>:<detail>` error and records
`Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` in the ledger.
`Drive` calls `$initializeWorkspace`, `$initializeConfiguration`,
`$acceptConfigurationChanged` (initial configuration data + empty change, and
runtime updates through `ApplyConfigurationChange`), `$startExtensionHost` and
`$activateByEvent` using `LAND_ACTIVATE_EVENT` (default `*`; delay
`LAND_DRIVE_DELAY_MS` or 300 ms); `ExtensionDelta` / `ApplyExtensionDelta`
compute and send the vanilla `IExtensionDescriptionDelta` through
`$deltaExtensions`, and `LAND_EXTENSION_DELTA_FILE` applies a JSON next snapshot
after activation. `ConfigurationInspect(Key, Data?)` returns the vanilla inspect
shape (`value`/`defaultValue`/`userValue`/`workspaceValue`/
`workspaceFolderValue`/`memoryValue`), and `VerifyCommit(InitData, Out)` refuses
a commit mismatch (`Cocoon:InitData:VersionMismatch:<init>:<product>`) before
hosting; `VerifyPackaging(Out)` requires the Rest tree `package.json` to be
`type: "module"` with `main` under `out/` (`Cocoon:Packaging:Esm:`/`:Main:`). A
`Telemetry` observer on `RegisterMainContext` (forwarded from `Main.ts` to
`Hooks/Telemetry` `LogEvent`) maps `$publicLog`/`$publicLog2` to
`maincontext.<Method>` spans without changing their generated classification.
`Lifecycle.ts` carries `ExitCodeName` (55/81/signal, used in Worker/Stdio exit
logs), `TerminationBudgetMs`, `ReconnectionGraceMs` and `WatchParent` (also
embedded in the stdio child with stdin-end exit and `VSCODE_PARENT_PID`
polling); the `Ready` -> `Initialized` -> RPC switch is shared through
`Port.RunPort` (socket path, Worker MessagePort and Stdio child); `Main.ts` is a
composition root with no handshake logic of its own. `Test/MainContext.test.ts`,
`Test/InitData.test.ts`, `Test/Handshake.test.ts`, `Test/Socket.test.ts`,
`Test/Relay.test.ts`, `Test/RelayIntegration.test.ts`,
`Test/RouteParity.test.ts`, `Test/Variants.test.ts`, `Test/Boundary.test.ts`,
`Test/RouteState.test.ts`, `Test/Observed.test.ts`, `Test/Tiles.test.ts`,
`Test/Runtime.test.ts` and `Test/ESBuildConfig.test.ts` are the gates (15 files
/ 99 tests): 89 identifiers / 565 `$` methods against Water
`Target/Protocol.json` and the generated table (`MAIN_CONTEXT_ROWS` 89,
`MAIN_CONTEXT_METHODS` 565, `RELAY_COUNT` 0, `UPSTREAM_COUNT` 565, `DIGEST`
`461581e1...`; classification 6 `Native`, 0 `Relay`, 559 `Upstream`, 0
`Discard`), 89/89 partitioned in Water `Coverage.json` (`route`: all 89/89
observed, gap 0; 89/89 Policy rows with evidence), 89/89 rows in
`Target/RouteState.json` (`RouteState/0.0.1`, product boundary enforced; after
`Water Route --Promote` all 89 `MainContext` rows and the 3 `Drive` shapes are
`ProductTile`, 402 promoted total), observed MainThread shapes in
`Target/Harness/Events.json` (89 shape events + 0 method events / 0 pairs / 89
shapes; `MainThreadChatSkills/$getTools` normalized through the
`MainThreadChatSkills -> MainThreadLanguageModelToolsShape` proxy alias; every
observed pair classifies `Native` or `Relay`), 12 Cocoon tile rows (6 `Relay`: 5
`DriveCalls` + 1 `DeltaCalls` Drive calls + 6 `Native` bootstrap replies;
registry API `Known`/`Handle`/`Evidence_Of`/`Evidence_Errors`/`Path_Errors`)
plus 12 `InitDataDefaults`, `Target/receipts/MainContext.json` (89 observed / 89
corroborated / 89 productTile / 89 policyRows; native 6 / relay 0 / upstream 559
/ discard 0; generated summary) and `Target/receipts/Corroboration.json` (Water
corroboration row schema) written from gate output, 0 silent; standard
`Cocoon-Bridge`.

**Initialization Data Synthesis** - `Source/Protocol/InitData.ts`
`BuildInitData` honors `LAND_INIT_DATA_FILE`; otherwise it reads `product.json`,
scans extension roots from `LAND_EXTENSION_DIRS` (or the Rest `extensions/`
directory), creates storage and log directories (`LAND_STORAGE_HOME`,
`LAND_LOGS_DIR`), seeds telemetry identifiers and falls back to `ProductVersion`
or `1.118.0`.

**Process Lifecycle** - `SIGINT`, `SIGTERM` and timed exit run
`Source/Protocol/Socket.ts` `Cleanup`, which destroys sockets, closes the
listener and removes the socket file. `LAND_SHIM_EXIT_AFTER_MS` adds a timed
smoke-test exit. Because the host runs in-process, an extension-host crash exits
Cocoon and Mountain's health monitor owns restart.

**Loopback Debug Server** - `Source/Debug/Server.ts` starts only when
`DebugServer=cocoon` or `both` (default port `9934`, `DebugServerPortCocoon`),
and `Main.ts` wires it at startup so `/health` carries `bridge.MainContext` (the
`MainContext` ledger snapshot: `Native`, `Relay`, `Upstream`, `Discard`,
`Generated` summary, per-surface counts and recorded non-native reasons). It
exposes `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`
and `/processes` over `127.0.0.1` only. `RegisterHooks` late-binds extension,
command and health hooks.

**Dev-Only Telemetry** - `PostHog` is decommissioned and no longer an active
pipe. `OTLP` remains for research and opt-in local development: it POSTs
`resourceSpans` to `Pipe` (default `http://127.0.0.1:4318`) and returns early
when `NODE_ENV=production`; `Capture` (master kill switch) and `Emit` gate it.

**Structured Logging** - `CocoonDevLog` filters `[DEV:<TAG>]` lines through the
`Trace` environment variable (`all`, `short`, or a comma-separated tag list).
`LandFixLog` writes `[LandFix:<Tag>]` lines controlled by `Mend` (`off`,
`short`, `long`, or a tag allowlist) and survives esbuild's `drop: ["console"]`.

**Build Variants** - `Source/Configuration/Route.ts` owns the route record and
Vine policy mirror (`RouteFromEnv`, `RoutePolicies`, `PolicyOf`, `AllowsPeer`,
`TLSEnabled`); `Source/Configuration/Variants.ts` preserves every Cocoon build
configuration as a mapping: `Main` (full sidecar composition root), `Child`
(`LAND_EXTHOST_CHILD=1`, `Bootstrap/Cocoon/Child.ts`: `_VSCODE_FILE_ROOT` +
`extensionHostProcess.js`), `Bridge` (`Bridge/MainContext.ts`: generated
`MainContext` handlers forwarding `Relay` calls to Mountain), `Hooks`
(`Hooks/{Telemetry,Debug,DevLog}.ts`, gated by `LAND_COCOON_HOOKS`), `Bundle`
(esbuild production single-file) and `Source` (unminified dev files), plus
`HostingVariants` (`ServerChild`, `CocoonChild`, `CocoonInProcess`, `WebWorker`,
`WASM`, `None`) and `TransportVariants` (`Pipe`, `InheritedSocket`,
`MessagePort`, `Bridge`, `Stdio`). Runtime selection is explicit through
`Bootstrap/Cocoon/Hosting.ts` `HostingPlan()` and `Protocol/Socket.ts`
`TransportPlan()`/`SocketSource()`: `CocoonInProcess` runs in-process,
`CocoonChild` delegates to `RunChild` (or `RunStdio` for `Stdio`), `WebWorker`
runs `Worker.ts` `RunWorker` (a `worker_threads` Worker hosting the Node
`extensionHostProcess.js` entry over MessagePort; requires the `MessagePort`
transport, else `Cocoon:Hosting:WebWorker:RequiresMessagePort:<name>`),
`ServerChild` reports External (vanilla server owns the extension host) and
returns, `None` logs and returns; `WASM` throws
`Cocoon:Hosting:WASM:Unsupported` (Grove WASM retirement stays coordinated with
the Grove owner; row preserved). `Pipe`/`Bridge` listen on
`LAND_EXTHOST_SOCKET`/`PipePath()`, `InheritedSocket` wraps
`LAND_EXTHOST_FD`/`VSCODE_EXTHOST_FD` as a connected `net.Socket` with no
listener (missing/invalid fd refuses explicitly), `MessagePort` runs over the
worker `MessageChannel` (`Port.ts` `RunPort`: Ready -> InitData -> Initialized
-> `RPCProtocol`; `SocketSource` refuses non-socket plans with
`Cocoon:Transport:<Name>:NotSocket`; `InProcess` + `MessagePort` refuses
`IncompatibleHosting`), `Stdio` runs `Stdio.ts` `RunStdio` (child process with
4-byte big-endian length-prefixed stdin/stdout frames and a `process.parentPort`
MessagePort shim, logs to stderr). Unsupported rows stay as `Supported: false`
mappings with a reason (`WASM` only among hosting/transport rows).
`SelectVariant` resolves `LAND_COCOON_VARIANT`/`LAND_EXTHOST_CHILD`/route
policy/`NODE_ENV`/ `Bundle`; the ESBuild Bootstrap config selects its
entry/outbase/outdir through `BundleTarget(process.env)` and both Bootstrap and
Target configs emit the
`__LAND_COCOON_VARIANT__`/`__LAND_COCOON_BUILD__`/`__LAND_COCOON_HOSTING__`/
`__LAND_COCOON_TRANSPORT__` defines. `Source/prepublishOnly.sh` selects
`LAND_COCOON_VARIANT` (`Main` default, `Child`, `Bridge`, `Hooks`, `All`) and
`LAND_COCOON_BUILD` (`Source`, `Bundle`, `Both` default), builds each bundle
into its own outdir (so `All` keeps every output) and refuses hosting/transport
names passed as content variants (they are runtime-selected) with exit 1. Smoke:
`Source/Smoke.mjs` (Node script; `pnpm smoke`; not `.sh`, so Gate::Shell
`ShellAllowlist` sees only the allowed `Source/Run.sh` and
`Source/prepublishOnly.sh`) builds every content variant
(`Main`/`Child`/`Bridge`/ `Hooks` Bundle + All Bundle + All Source),
`node --check`s and loads each output, runs the R1/R2/R3/R4/R5/R10/R30/R31/R33
route smokes against bundled `Main.js`, and writes `Target/receipts/Build.json`
(`Build/0.0.1`: 4 variant rows, Source 28 files / 42,587 B, 9 route rows all
exit 0). Variant campaign routes: R33 Node headless
(`Node`/`None`/`CocoonNode`/`WebSocketDirect`/`ExtensionHost`), R3 sidecar
(`Tauri`/`Static`/`CocoonNode`/`TauriIPC`/`Static,ExtensionHost`), R5 IPC
(`Tauri`/`Bundled`/`CocoonNode`/`TauriChannel`/`IPC`), R30 embedded
(`Tauri`/`Embedded`/`CocoonNode`/`TauriIPC`/`Static,ExtensionHost`), R31 minimal
(`Tauri`/`Embedded`/`None`/`TauriIPC`/`Static` -> hosting `None`), R10 worker
(`Tauri`/`Static`/`WebWorker`/`TauriIPC`/`Static,ExtensionHostWorker` -> hosting
`WebWorker`, transport `MessagePort`); R3/R5/R10/R30/R33 use the fixture Rest
tree `Test/Fixtures/Rest` (minimal `VSBuffer`, `PersistentProtocol`,
`RPCProtocol`, a fixture `extensionHostProcess.js` and `package.json` with
`type: "module"`/`main: "./out/main.js"` so `VerifyPackaging` runs on every
route smoke) to run the full `Ready` -> `InitData` -> `Initialized` -> RPC
handshake, assert the `$activateByEvent` activation marker and
`vanilla extension host started`, plus sidecar parity markers:
`$acceptConfigurationChanged`, `$startExtensionHost`, `$activateByEvent`,
`$deltaExtensions` (with `LAND_EXTENSION_DELTA_FILE`) and InitData `commit=dev`
/ `version=1.118.0` / numeric `parentPid`. Latest receipt:
`Target/Bootstrap/Implementation/Cocoon/Main.js` 193,623 B, `Child/Child.js` 635
B, `Target/Bridge/MainContext.js` 167,934 B, `Target/Hooks/Telemetry.js` 1,116
B; `LAND_COCOON_BUILD=Source` 28 JS files / 42,587 B (`Child/Child.js` 635 B,
`Target/Bridge/MainContext.js` 206 B, `Target/Hooks/Telemetry.js` 524 B), all
`node --check` clean and `Configuration/Variants.js`/`Target/Hooks/Telemetry.js`
load clean; bundled Main.js runs `LandExtensionHost=None`/`ServerNode` (exit 0
with explicit hosting line), throws `Cocoon:Hosting:WASM:Unsupported` /
`Cocoon:Hosting:WebWorker:RequiresMessagePort:Stdio` /
`Cocoon:Transport:MessagePort:IncompatibleHosting:CocoonInProcess` /
`Cocoon:Transport:InheritedSocket:MissingFd` (exit 1), runs WebWorker
(worker_threads + MessagePort) and Stdio child hosting against the real Rest
output with cleanup (exit 0), and listens/cleans up on a custom
`LAND_EXTHOST_SOCKET` (exit 0, socket removed); Source mode emits the unminified
`Target/**` tree.

**Build Pipeline** - `Source/prepublishOnly.sh` (variant build) and
`Source/Smoke.mjs` (variant/route smoke + Build receipt). `prepublishOnly.sh`
compiles `Source/Configuration` with `Rest Compile`, compiles the source tree
with `Rest Compile` (OXC), and produces the self-contained
`Target/Bootstrap/Implementation/Cocoon/Main.js` bundle through `Rest Bundle`
(Rolldown). `Configuration/BundlePlan.ts` reads `BundleTarget`,
`ResolveDefines` from `@codeeditorland/wind`, `CocoonTierDefine` and the
Cocoon build/hosting/transport/variant environment to write the bundle's
define and target files.

---

## Core Architecture Principles 🏗️

| Principle                   | Description                                                                                                                                                               | Key Components                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Host, Don't Reimplement** | The vanilla `VS Code` extension host is the runtime. Cocoon owns process supervision, initialization data and protocol plumbing, not a second API shim.                   | `Bootstrap/Implementation/Cocoon/Main.ts`                            |
| **Stock Protocol**          | Speak `RPCProtocol` / `MainContext` / `ExtHostContext` loaded from the Rest output so the hosted host sees the same wire protocol as `VS Code`.                           | `PersistentProtocol`, `RPCProtocol`, `RegisterMainHandlers`, `Drive` |
| **Data In, Not Code**       | Initialization data is synthesized JSON from `product.json` and manifests with environment overrides; no extension API is hand-written.                                   | `BuildInitData`, `ScanExtensions`, `LAND_*`                          |
| **Loopback Only**           | Extension-host IPC uses a private temp socket or named pipe; the optional `DebugServer` binds `127.0.0.1` only.                                                           | `RunParent`, `Debug/Server.ts`                                       |
| **Production Silence**      | PostHog is decommissioned; only dev-only opt-in OTLP telemetry and the opt-in `DebugServer` remain, gated by `NODE_ENV`, `Capture` and `Emit`; Rolldown removes dead code. | `Telemetry/*`, `Debug/Server.ts`, `Configuration/BundlePlan.ts`      |

---

## System Architecture 🏗️

```mermaid
graph LR
    classDef rest     fill:#e0f0ff,stroke:#2471a3,stroke-width:2px,color:#001030;
    classDef cocoon   fill:#d0d8ff,stroke:#4a6fa5,stroke-width:2px,color:#001050;
    classDef child    fill:#d4f5d4,stroke:#27ae60,stroke-width:2px,color:#0a3a0a;
    classDef side     fill:#fff3c0,stroke:#f39c12,stroke-width:1px,color:#5a3e00;
    classDef ext      fill:#ebebeb,stroke:#888,stroke-width:1px,stroke-dasharray:5 5,color:#333;

    subgraph REST["Rest 🌊 - Compiled VS Code Tree"]
        Out["Target/Microsoft/VSCode/out<br/>vs/workbench/api/node/extensionHostProcess.js"]:::rest
        Proto["vs/base/parts/ipc + rpcProtocol + extHost.protocol"]:::rest
    end

    subgraph COCOON["Cocoon 🦋 - Single Process"]
        Resolve["ResolveOut - LAND_VSCODE_OUT / @codeeditorland/rest"]:::cocoon
        Init["BuildInitData - product.json + manifests"]:::cocoon
        Socket["net.Server - Unix socket / named pipe"]:::cocoon
        EH["Vanilla extension host<br/>extensionHostProcess.js (imported in-process)"]:::child
        RPC["RPCProtocol - MainContext handlers<br/>ExtHostWorkspace / Configuration / ExtensionService"]:::child
        Debug["Debug/Server.ts - 127.0.0.1:9934 (opt-in)"]:::side
        Telemetry["Telemetry - OTLP only (dev opt-in)"]:::side
    end

    subgraph WIND["Wind 🍃 - Build Defines"]
        Defines["ResolveDefines + ESBuild config"]:::ext
    end

    Out --> Resolve
    Proto --> RPC
    Resolve --> Init
    Init --> Socket
    Socket -- VSCODE_EXTHOST_IPC_HOOK --> EH
    EH <-- PersistentProtocol --> Socket
    Socket --> RPC
    RPC -- activateByEvent --> EH
    Debug -. introspection .-> EH
    Telemetry -. dev spans/events .-> Debug
    Defines -. build time .-> Resolve
```

**Connection paths:**

| Path                        | Protocol / Mechanism                                      | Use Case                                                                               |
| --------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Rest 🌊 → Cocoon 🦋         | `Target/Microsoft/VSCode/out` (`vs/**`, `product.json`)   | Vanilla extension host modules and protocol code                                       |
| Cocoon → extension host     | Private Unix socket / named pipe, in-process import       | Same-process vanilla extension host                                                    |
| Extension host ↔ Cocoon     | `PersistentProtocol` + `RPCProtocol`                      | `Ready` / `Initialized` handshake and extension activation                             |
| Cocoon → DebugServer client | HTTP on `127.0.0.1:9934` (`DebugServer=cocoon` or `both`) | `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes` |
| Cocoon → OTLP collector     | HTTP `POST /v1/traces` to `Pipe`                          | Dev-only opt-in span export (PostHog decommissioned)                                   |
| Wind 🍃 → Cocoon build      | `ResolveDefines` import at build time                     | Shared bundler define vocabulary                                                       |

---

## Key Components 🧩

| Component         | Path                                             | Description                                                                                                                                              |
| ----------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main Entry        | `Source/Bootstrap/Implementation/Cocoon/Main.ts` | Single-process host: resolves the Rest output, builds `InitData`, imports the vanilla extension host, speaks `RPCProtocol` and drives activation.        |
| Debug Server      | `Source/Debug/Server.ts`                         | Opt-in loopback HTTP inspection surface on `127.0.0.1:9934` with `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes`. |
| Dev Log           | `Source/Services/Dev/Log.ts`                     | `Trace`-filtered `[DEV:<TAG>]` logger mirrored from Mountain's `dev_log!`.                                                                               |
| LandFix Log       | `Source/Utility/Land/Fix/Log.ts`                 | `Mend`-controlled structured `[LandFix:<Tag>]` logger that survives console dropping.                                                                    |
| OTLP Bridge       | `Source/Telemetry/OTLPBridge.ts`                 | Dev-only opt-in `resourceSpans` export with `CaptureSpan`, `WithSpan` and `TraceIdentifier`; PostHog is decommissioned.                                  |
| ESBuild Base      | `Source/ESBuild.ts`, `Source/ESBuild.js`         | Base build options for compiling configuration files into `Configuration/`.                                                                              |
| ESBuild Configs   | `Source/Configuration/ESBuild/`                  | `Base`, `Bootstrap`, `Compile` and `Target` configs plus `Constant/Environment/Constant.ts`.                                                             |
| Prepublish Script | `Source/prepublishOnly.sh`                       | Variant build: fatal config compilation, optional `Compiler=Rest` pass, then the self-contained bootstrap bundle.                                        |
| Smoke Script      | `Source/Smoke.mjs`                               | Builds every variant, runs R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes, writes `Target/receipts/Build.json`.                                             |
| Element Card      | `Template.rs`                                    | Index-card renderer for the Element (`🦋`).                                                                                                              |

---

## Project Structure 🗺️

```text
Element/Cocoon/
├── Configuration/                  # Compiled ESBuild config output (JS + maps)
│   └── ESBuild/
│       ├── Bootstrap.js
│       ├── Target.js
│       ├── Config/{Base,Bootstrap,Compile,Target}/Config.js
│       └── Constant/Environment/Constant.js
├── Documentation/                  # Internal GitHub docs (Architecture, DeepDive, plans)
├── Model/
│   └── Changes.md                  # Generated change projection (do not edit)
├── Source/
│   ├── Bootstrap/
│   │   └── Implementation/Cocoon/Main.ts   # Single-process extension host
│   ├── Configuration/ESBuild/
│   │   ├── Bootstrap.ts
│   │   ├── Target.ts
│   │   ├── Config/Base/Config.ts
│   │   ├── Config/Bootstrap/Config.ts
│   │   ├── Config/Compile/Config.ts
│   │   ├── Config/Target/Config.ts
│   │   └── Constant/Environment/Constant.ts
│   ├── Debug/Server.ts             # Loopback DebugServer
│   ├── ESBuild.ts                  # Base build options
│   ├── ESBuild.js                  # Compiled base options
│   ├── Services/Dev/Log.ts         # Tag-filtered dev logger
│   ├── Telemetry/OTLPBridge.ts     # Dev-only opt-in OTLP bridge (PostHog decommissioned)
│   ├── Utility/Land/Fix/Log.ts     # LandFix structured logger
│   ├── prepublishOnly.sh           # Variant build script
│   └── Smoke.mjs                    # Variant/route smoke + Build receipt
├── Test/                           # Gates (15 files / 100 tests)
├── Template.rs                     # Element index card
├── package.json
├── tsconfig.json
├── CHANGELOG.md
└── README.md
```

---

## In the Land Project 🔌

`Cocoon` is the `Node.js` extension host of the **Land** 🏞️ Code Editor.
**Rest** 🌊 compiles the `VS Code` tree; Cocoon hosts its vanilla extension host
in a single process and supplies the initialization data and main-thread
protocol plumbing. Cocoon hosts the VS Code (JavaScript/TypeScript) extension
host; **Grove** 🌳 is the Rust/WebAssembly extension host for native extensions:

| Role          | Language                   | Runtime                   | Isolation                            |
| ------------- | -------------------------- | ------------------------- | ------------------------------------ |
| **Cocoon** 🦋 | `TypeScript`, `JavaScript` | `Node.js`, single process | In-process host + loopback IPC       |
| **Grove** 🌳  | `Rust`                     | `Wasmtime` sandbox        | Extension host for native extensions |

### Integration 🔗

| Consumer        | How Cocoon is Used                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Rest** 🌊     | Provides the compiled `VS Code` output (`Target/Microsoft/VSCode/out`, including `extensionHostProcess.js` and the protocol modules) that Cocoon hosts.               |
| **Wind** 🍃     | Supplies `ResolveDefines` and build configuration helpers imported by the ESBuild configs.                                                                            |
| **Mountain** ⛰️ | Native shell that runs Cocoon as its `Node.js` extension host; Cocoon hosts the vanilla extension host in-process and exposes `DebugServer` / telemetry when enabled. |
| **Common** 🧩   | Owns the shared build define vocabulary mirrored into Wind's `Defines.ts`.                                                                                            |
| **Grove** 🌳    | Rust/WASM extension host (native extensions).                                                                                                                         |
| **Sky** 🌌      | Workbench whose extension-facing API is provided by the hosted vanilla extension host.                                                                                |

---

## Getting Started 🚀

### Prerequisites 📦

- **Node.js** 24.22.3 or later (required by `@codeeditorland/rest`; the package
  itself declares no `engines` field)
- **pnpm** (monorepo package manager)
- A compiled `VS Code` tree from Rest, or `LAND_VSCODE_OUT` pointing at a
  directory that contains `vs/workbench/api/node/extensionHostProcess.js`

### Build 📦

```bash
cd Element/Cocoon
pnpm install
pnpm run type-check
pnpm run prepublishOnly
pnpm run smoke   # variants + R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes + Build.json
pnpm run gate    # test + type-check + smoke
```

`pnpm run gate` is the single local gate (tests, type-check, self-contained
smoke + `Target/receipts/Build.json`). The shell scripts are
`Source/prepublishOnly.sh` (variant build) and `Source/Smoke.mjs` (smoke); after
every `build_source` the build removes declaration artifacts from the
Water-owned `Configuration/Generated` tree (`clean_generated_declarations`), and
the Boundary/Smoke gates require that directory to contain only
`MainContext.ts` + `.Water_Emit.json`: configuration files are compiled with
`Source/ESBuild.ts`, then either the esbuild pass or the optional
`Compiler=Rest` per-file pass compiles `Source/**/*.ts`, and finally the
self-contained bootstrap bundle is written to
`Target/Bootstrap/Implementation/Cocoon/Main.js`. When `Compiler=Rest` is set,
`RestBinary` defaults to `../../Target/debug/Rest`.

### Test 🧪

```bash
# Type-check the TypeScript sources
pnpm run type-check

# Smoke-run the bootstrap bundle against a Rest output
LAND_VSCODE_OUT=/path/to/Rest/Target/Microsoft/VSCode/out \
LAND_SHIM_EXIT_AFTER_MS=5000 \
node Target/Bootstrap/Implementation/Cocoon/Main.js
```

Cocoon currently ships no unit-test suite; `vitest` is present in
`devDependencies` but `tests/` is not yet populated.

### Runtime Environment ⚙️

| Variable                  | Purpose                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------- |
| `LAND_VSCODE_OUT`         | Root of the compiled `VS Code` tree containing `vs/.../extensionHostProcess.js`        |
| `LAND_INIT_DATA_FILE`     | JSON file used as `InitData` instead of synthesizing it                                |
| `LAND_EXTENSION_DIRS`     | Comma-separated extension roots to scan (defaults to the Rest `extensions/` directory) |
| `LAND_STORAGE_HOME`       | Storage root for `globalStorage` / `workspaceStorage` (default temp directory)         |
| `LAND_LOGS_DIR`           | Log directory for the extension host (default temp directory)                          |
| `LAND_ACTIVATE_EVENT`     | Activation event passed to `$activateByEvent` (default `*`)                            |
| `LAND_SHIM_EXIT_AFTER_MS` | Auto-exit timer for smoke runs                                                         |
| `DebugServer`             | `off`, `mountain`, `cocoon` or `both`; `DebugServerPortCocoon` defaults to `9934`      |
| `Trace`                   | Tag filter for `CocoonDevLog` (`all`, `short`, or comma-separated tags)                |
| `Mend`                    | `LandFixLog` mode (`off`, `short`, `long`) or tag allowlist                            |
| `Capture`, `Emit`, `Pipe` | OTLP telemetry gates and endpoint (`.env.Land.Telemetry`)                              |

### Key Dependencies 🧩

| Package                                                                               | Purpose                                                                                 |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `@codeeditorland/rest` (0.0.1)                                                        | Compiled `VS Code` tree: `extensionHostProcess.js`, `product.json` and protocol modules |
| `@codeeditorland/wind` (0.0.1)                                                        | `ResolveDefines` and shared build configuration helpers                                 |
| `esbuild` (0.28.2)                                                                    | Bundling and configuration compilation                                                  |
| `@playform/build` (0.3.6)                                                             | Build wrapper used by the `Build` scripts                                               |
| `deepmerge-ts` (8.0.2)                                                                | Merging ESBuild configurations                                                          |
| `@types/node` (26.6.12)                                                               | Node.js type definitions                                                                |
| `cross-env` (10.1.0), `ulid` (3.0.2), `vitest` (5.1.2), `@vitest/coverage-v8` (5.1.2) | Development tooling                                                                     |

Runtime code uses Node built-ins only; `@codeeditorland/rest` and
`@codeeditorland/wind` are the two package dependencies.

---

## Security 🔒

Cocoon enforces security at multiple layers:

| Layer                     | Mechanism                                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **In-Process Host**       | The vanilla extension host is imported into Cocoon's single process; `stdout` / `stderr` are forwarded and cleanup runs on exit or signal.                    |
| **Private IPC**           | Extension-host IPC uses a random Unix socket in `os.tmpdir()` or a `Windows` named pipe `\\.\pipe\land-exthost-<uuid>`; the socket is removed during cleanup. |
| **Loopback Debug Server** | Binds `127.0.0.1` only and starts only when `DebugServer=cocoon` or `both`; it is never enabled by default.                                                   |
| **Telemetry Gates**       | PostHog is decommissioned; OTLP is dev-only and opt-in, returning early when `NODE_ENV=production`; `Capture=false` is the master kill switch.                |
| **Process Cleanup**       | `Cleanup` destroys active sockets, closes the listener and removes the socket file on exit, `SIGINT` or `SIGTERM`.                                            |
| **Local Eval Surface**    | `/execute` evaluates JavaScript in the extension-host process; it is loopback-only and opt-in, and should be treated as a developer tool.                     |
| **No Embedded Secrets**   | Telemetry endpoints come from the environment (`Pipe`, `Emit`, `Capture`); no credentials are hardcoded.                                                      |

---

## Compatibility 🔌

Cocoon is designed to be compatible with:

| Target          | Integration                                                                            |
| --------------- | -------------------------------------------------------------------------------------- |
| **Node.js**     | 24.22.3 or later (as required by `@codeeditorland/rest`)                               |
| **Rest** 🌊     | Consumes the compiled `VS Code` tree under `Target/Microsoft/VSCode/out`               |
| **Wind** 🍃     | Imports `ResolveDefines` and build configuration helpers at build time                 |
| **Mountain** ⛰️ | Runs as the `Node.js` extension host; exposes `DebugServer` and telemetry when enabled |
| **Common** 🧩   | Shares the build define vocabulary through Wind's `Defines.ts`                         |
| **Grove** 🌳    | Rust/WASM extension host (native extensions)                                           |
| **Sky** 🌌      | Workbench whose extensions are served by the hosted vanilla extension host             |

---

## API Reference 📖

- [Documentation Index](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/README.md) 📖
- [Architecture](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/Architecture.md) -
  internal module structure, startup and data flow

- [Main Entry Point](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Bootstrap/Implementation/Cocoon/Main.ts) -
  single-process host, `InitData`, protocol handshake and activation
- [Debug Server](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Debug/Server.ts) -
  loopback HTTP inspection endpoints
- [Telemetry](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Telemetry/) -
  dev-only opt-in `OTLP` bridge (PostHog decommissioned)
- [ESBuild Configuration](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Configuration/ESBuild/) -
  Base, Bootstrap, Compile and Target configs
- [Build Script](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/prepublishOnly.sh) -
  release build pipeline and bootstrap bundle
- [Element Card](https://github.com/CodeEditorLand/Cocoon/tree/Current/Template.rs) -
  index-card renderer

---

## Related Documentation 📖

- [Land Documentation](https://github.com/CodeEditorLand/Land/tree/Current/Documentation/GitHub/README.md) -
  complete documentation index
- [CHANGELOG](https://github.com/CodeEditorLand/Cocoon/tree/Current/CHANGELOG.md) -
  version history
- **Rest** 🌊 - compiled `VS Code` tree and server build pipeline -
  [GitHub](https://github.com/CodeEditorLand/Rest)
- **Wind** 🍃 - service layer and shared build defines -
  [GitHub](https://github.com/CodeEditorLand/Wind)
- **Common** 🧩 - shared abstract foundation and build define vocabulary -
  [GitHub](https://github.com/CodeEditorLand/Common)
- **Grove** 🌳 - Rust/WASM extension host for native extensions -
  [GitHub](https://github.com/CodeEditorLand/Grove)
- **Mountain** ⛰️ - native desktop shell and backend -
  [GitHub](https://github.com/CodeEditorLand/Mountain)
- **Sky** 🌌 - workbench UI layer -
  [GitHub](https://github.com/CodeEditorLand/Sky)

---

## License ⚖️

This project is released into the public domain under the **Creative Commons CC0
Universal** license. You are free to use, modify, distribute, and build upon
this work for any purpose, without any restrictions. For the full legal text,
see the
[`LICENSE`](https://github.com/CodeEditorLand/Cocoon/tree/Current/LICENSE) file.

---

## Changelog 📜

Stay updated with our progress! See
[`CHANGELOG.md`](https://github.com/CodeEditorLand/Cocoon/tree/Current/CHANGELOG.md)
for a history of changes.

---

## Funding & Acknowledgements 🙏🏻

**Land** 🏞️ is proud to be an open-source endeavor. Our journey is significantly
supported by the organizations and projects that believe in the future of
open-source software.

This project is funded through
[NGI0 Commons Fund](https://NLnet.NL/commonsfund), a fund established by
[NLnet](https://NLnet.NL) with financial support from the European Commission's
[Next Generation Internet](https://ngi.eu) program. Learn more at the
[NLnet project page](https://NLnet.NL/project/Land).

<table>
	<thead>
		<tr>
			<th align="left">
				<strong>
					Land
				</strong>
			</th>
			<th align="left">
				<strong>
					PlayForm
				</strong>
			</th>
			<th align="left">
				<strong>
					NLnet
				</strong>
			</th>
			<th align="left">
				<strong>
					NGI0 Commons Fund
				</strong>
			</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td align="left" valign="middle">
				<a href="https://editor.land">
					<img width="60" src="https://raw.githubusercontent.com/CodeEditorLand/Asset/refs/heads/Current/Logo/Land.svg" alt="Land" />
				</a>
			</td>
			<td align="left" valign="middle">
				<a href="https://PlayForm.Cloud">
					<img width="76" src="https://raw.githubusercontent.com/PlayForm/Asset/refs/heads/Current/Logo/PlayForm.svg" alt="PlayForm" />
				</a>
			</td>
			<td align="left" valign="middle">
				<a href="https://NLnet.NL">
					<img width="240" src="https://NLnet.NL/logo/banner.svg" alt="NLnet" />
				</a>
			</td>
			<td align="left" valign="middle">
				<a href="https://NLnet.NL/commonsfund">
					<img width="240" src="https://NLnet.NL/image/logos/NGI0CommonsFund_tag_black_mono.svg" alt="NGI0 Commons Fund" />
				</a>
			</td>
		</tr>
	</tbody>
</table>

---

**Project Maintainers**: Source Open
([Source/Open@editor.land](mailto:Source/Open@editor.land)) |
[GitHub Repository](https://github.com/CodeEditorLand/Cocoon) |
[Report an Issue](https://github.com/CodeEditorLand/Cocoon/issues) |
[Security Policy](https://github.com/CodeEditorLand/Cocoon/security/policy)
