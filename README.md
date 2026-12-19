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

The `Node.js` Extension-Host Sidecar Shim for Land 🏞️

> **Mountain needs to run `VS Code`'s real extension host, but the host expects
> `VS Code`'s own IPC bootstrap, initialization data and main-thread RPC
> handlers. Without a shim it cannot start on its own.**

_"Host the real extension host as a child process, speak its `RPCProtocol`
handshake, and let the workbench do the rest."_

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](https://github.com/CodeEditorLand/Cocoon/tree/Current/LICENSE)
[![Node.js Version](https://img.shields.io/badge/Node.js-24.22.3+-blue.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM-blue.svg)](https://www.typescriptlang.org/)
[![ESBuild](https://img.shields.io/badge/ESBuild-0.28.2-yellow.svg)](https://esbuild.github.io/)

**[@codeeditorland/cocoon](https://www.npmjs.com/package/@codeeditorland/cocoon)** 📦

---

## Overview 📋

**Cocoon** is the `Node.js` extension-host sidecar shim for the **Land** 🏞️ Code
Editor. It does not reimplement the `VS Code` extension API; it hosts the
vanilla extension host compiled by **Rest** 🌊
(`out/vs/workbench/api/node/extensionHostProcess.js`) as a managed `Node.js`
child process and speaks the vanilla `RPCProtocol` / `MainContext` protocol with
it. In child mode (`LAND_EXTHOST_CHILD=1`) the same entry sets
`_VSCODE_FILE_ROOT` and imports the compiled extension host.

Parent mode resolves the Rest output (`LAND_VSCODE_OUT`,
`@codeeditorland/rest/Target/Microsoft/VSCode/out`, or sibling `Rest/` /
`Static/Application` paths), builds initialization data from `product.json` and
installed extension manifests, opens a loopback Unix socket (or `Windows` named
pipe), spawns itself in child mode with `VSCODE_EXTHOST_IPC_HOOK` and
`VSCODE_PARENT_PID`, and drives the handshake: `Ready` → `InitData` →
`Initialized` → `RPCProtocol`, then `$initializeWorkspace`,
`$initializeConfiguration`, `$startExtensionHost` and `$activateByEvent`.

**Cocoon is engineered to:**

1. **Host the Real Extension Host** - Launch Rest's compiled
   `extensionHostProcess.js` as a supervised child process instead of
   reimplementing the API surface.
2. **Speak the Vanilla Protocol** - Load `PersistentProtocol`, `NodeSocket`,
   `RPCProtocol`, `MainContext` and `ExtHostContext` from the Rest output and
   complete the stock handshake.
3. **Synthesize Initialization Data** - Scan `product.json` and extension
   directories (`LAND_EXTENSION_DIRS`) to build the `InitData` the host expects.
4. **Expose Runtime Introspection** - Optional loopback `DebugServer` (`:9934`)
   and tagged/dev logging for diagnosing the sidecar.
5. **Keep Telemetry and Builds Lean** - `PostHog` and `OTLP` telemetry disabled
   in production, with an `esbuild` pipeline and a self-contained bootstrap
   bundle.

---

## Key Features 🦋

**Parent / Child Sidecar** - `Source/Bootstrap/Implementation/Cocoon/Main.ts`
runs in two modes. The parent resolves the Rest output, builds `InitData`, opens
a private socket and spawns itself with `LAND_EXTHOST_CHILD=1`. The child sets
`_VSCODE_FILE_ROOT` and imports `vs/workbench/api/node/extensionHostProcess.js`.

**Vanilla Protocol Bridge** - The parent loads `PersistentProtocol`,
`NodeSocket`, `VSBuffer`, `RPCProtocol`, `MainContext` and `ExtHostContext` from
the Rest output. `RegisterMainHandlers` registers a proxy for every
`MainContext` identifier (answering `$getInitialState`, `$getTools`,
`$getCommands`, `$getExtension`, `$asBrowserUri` and `$logExtensionHostMessage`,
with safe defaults for the rest). `Drive` calls `$initializeWorkspace`,
`$initializeConfiguration`, `$startExtensionHost` and `$activateByEvent` using
`LAND_ACTIVATE_EVENT` (default `*`).

**Initialization Data Synthesis** - `BuildInitData` honors
`LAND_INIT_DATA_FILE`; otherwise it reads `product.json`, scans extension roots
from `LAND_EXTENSION_DIRS` (or the Rest `extensions/` directory), creates
storage and log directories (`LAND_STORAGE_HOME`, `LAND_LOGS_DIR`), seeds
telemetry identifiers and falls back to `ProductVersion` or `1.118.0`.

**Process Lifecycle** - Child `stdout` / `stderr` are forwarded with `[exthost]`
/ `[exthost:err]` prefixes. `SIGINT`, `SIGTERM` and child exit run `Cleanup`,
which destroys sockets, sends `SIGTERM` to the child, closes the listener and
removes the socket file. `LAND_SHIM_EXIT_AFTER_MS` adds a timed smoke-test exit.

**Loopback Debug Server** - `Source/Debug/Server.ts` starts only when
`DebugServer=cocoon` or `both` (default port `9934`, `DebugServerPortCocoon`).
It exposes `/health`, `/layers`, `/execute`, `/extensions`, `/commands`,
`/command` and `/processes` over `127.0.0.1` only. `RegisterHooks` late-binds
extension and command introspection.

**`PostHog` and `OTLP` Telemetry** - The `PostHog` bridge buffers events
(default 3 s / 50 events) and POSTs directly to `/batch/` with `node:https`; the
`OTLP` bridge POSTs `resourceSpans` to `Pipe` (default `http://127.0.0.1:4318`)
and shares its trace identifier with `PostHog` as `$trace_id`. Both return early
when `NODE_ENV=production`, and `Capture`, `Report` and `Emit` gate each pipe.

**Structured Logging** - `CocoonDevLog` filters `[DEV:<TAG>]` lines through the
`Trace` environment variable (`all`, `short`, or a comma-separated tag list).
`LandFixLog` writes `[LandFix:<Tag>]` lines controlled by `Mend` (`off`,
`short`, `long`, or a tag allowlist) and survives esbuild's `drop: ["console"]`.

**ESBuild Pipeline** - `Source/Configuration/ESBuild/` holds the Base,
Bootstrap, Compile and Target configs plus environment constants. They import
the shared `ResolveDefines` from `@codeeditorland/wind`. `prepublishOnly.sh`
builds config files, then either runs the optional `Compiler=Rest` per-file pass
or the esbuild pass, and finally produces the self-contained
`Target/Bootstrap/Implementation/Cocoon/Main.js` bundle.

---

## Core Architecture Principles 🏗️

| Principle                   | Description                                                                                                                                             | Key Components                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Host, Don't Reimplement** | The vanilla `VS Code` extension host is the runtime. Cocoon owns process supervision, initialization data and protocol plumbing, not a second API shim. | `Bootstrap/Implementation/Cocoon/Main.ts`                            |
| **Stock Protocol**          | Speak `RPCProtocol` / `MainContext` / `ExtHostContext` loaded from the Rest output so the child sees the same wire protocol as `VS Code`.               | `PersistentProtocol`, `RPCProtocol`, `RegisterMainHandlers`, `Drive` |
| **Data In, Not Code**       | Initialization data is synthesized JSON from `product.json` and manifests with environment overrides; no extension API is hand-written.                 | `BuildInitData`, `ScanExtensions`, `LAND_*`                          |
| **Loopback Only**           | Child IPC uses a private temp socket or named pipe; the optional `DebugServer` binds `127.0.0.1` only.                                                  | `RunParent`, `Debug/Server.ts`                                       |
| **Production Silence**      | Telemetry and debug surfaces are gated by `NODE_ENV`, `Capture`, `Report`, `Emit` and `DebugServer`; esbuild removes dead code.                         | `Telemetry/*`, `Debug/Server.ts`, `Configuration/ESBuild/*`          |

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

    subgraph PARENT["Cocoon 🦋 - Parent Shim"]
        Resolve["ResolveOut - LAND_VSCODE_OUT / @codeeditorland/rest"]:::cocoon
        Init["BuildInitData - product.json + manifests"]:::cocoon
        Socket["net.Server - Unix socket / named pipe"]:::cocoon
        Debug["Debug/Server.ts - 127.0.0.1:9934 (opt-in)"]:::side
        Telemetry["Telemetry - PostHog + OTLP (dev only)"]:::side
    end

    subgraph CHILD["Cocoon Child - LAND_EXTHOST_CHILD=1"]
        EH["Vanilla extension host<br/>extensionHostProcess.js"]:::child
        RPC["RPCProtocol - MainContext handlers<br/>ExtHostWorkspace / Configuration / ExtensionService"]:::child
    end

    subgraph WIND["Wind 🍃 - Build Defines"]
        Defines["ResolveDefines + ESBuild config"]:::ext
    end

    Out --> Resolve
    Proto --> RPC
    Resolve --> Init
    Init --> Socket
    Socket -- spawn + VSCODE_EXTHOST_IPC_HOOK --> EH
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
| Cocoon parent → child       | `LAND_EXTHOST_CHILD=1` + private Unix socket / named pipe | Supervised extension host process                                                      |
| Child ↔ parent              | `PersistentProtocol` + `RPCProtocol`                      | `Ready` / `Initialized` handshake and extension activation                             |
| Cocoon → DebugServer client | HTTP on `127.0.0.1:9934` (`DebugServer=cocoon` or `both`) | `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes` |
| Cocoon → PostHog            | HTTPS `POST /batch/` via `node:https`                     | Development-only event capture                                                         |
| Cocoon → OTLP collector     | HTTP `POST /v1/traces` to `Pipe`                          | Development-only span export                                                           |
| Wind 🍃 → Cocoon build      | `ResolveDefines` import at build time                     | Shared bundler define vocabulary                                                       |

---

## Key Components 🧩

| Component         | Path                                             | Description                                                                                                                                              |
| ----------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main Entry        | `Source/Bootstrap/Implementation/Cocoon/Main.ts` | Parent / child sidecar shim: resolves the Rest output, builds `InitData`, spawns the host, speaks `RPCProtocol` and drives activation.                   |
| Debug Server      | `Source/Debug/Server.ts`                         | Opt-in loopback HTTP inspection surface on `127.0.0.1:9934` with `/health`, `/layers`, `/execute`, `/extensions`, `/commands`, `/command`, `/processes`. |
| Dev Log           | `Source/Services/Dev/Log.ts`                     | `Trace`-filtered `[DEV:<TAG>]` logger mirrored from Mountain's `dev_log!`.                                                                               |
| LandFix Log       | `Source/Utility/Land/Fix/Log.ts`                 | `Mend`-controlled structured `[LandFix:<Tag>]` logger that survives console dropping.                                                                    |
| PostHog Bridge    | `Source/Telemetry/Post/Hog/Bridge.ts`            | Composes the `PostHog` atoms and exposes `CaptureEvent`, `CaptureError`, `CaptureHandler`, `CaptureStub`, `CaptureEntryLoad`, `Initialize`.              |
| PostHog Atoms     | `Source/Telemetry/PostHog/`                      | `Buffer`, `Configuration`, `Event`, `Identifier` and `Transport` for direct `/batch/` delivery.                                                          |
| OTLP Bridge       | `Source/Telemetry/OTLPBridge.ts`                 | Fire-and-forget `resourceSpans` export with `CaptureSpan`, `WithSpan` and `TraceIdentifier`.                                                             |
| ESBuild Base      | `Source/ESBuild.ts`, `Source/ESBuild.js`         | Base build options for compiling configuration files into `Configuration/`.                                                                              |
| ESBuild Configs   | `Source/Configuration/ESBuild/`                  | `Base`, `Bootstrap`, `Compile` and `Target` configs plus `Constant/Environment/Constant.ts`.                                                             |
| Run Script        | `Source/Run.sh`                                  | Development watch build of configuration and source TypeScript files.                                                                                    |
| Prepublish Script | `Source/prepublishOnly.sh`                       | Fatal build: config compilation, optional `Compiler=Rest` pass, then the self-contained bootstrap bundle.                                                |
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
│   │   └── Implementation/Cocoon/Main.ts   # Parent / child sidecar shim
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
│   ├── Telemetry/
│   │   ├── OTLPBridge.ts
│   │   ├── Post/Hog/Bridge.ts
│   │   └── PostHog/{Buffer,Configuration,Event,Identifier,Transport}.ts
│   ├── Utility/Land/Fix/Log.ts     # LandFix structured logger
│   ├── Run.sh                      # Development watch build
│   └── prepublishOnly.sh           # Release build
├── Test/                           # Reserved test directory (currently empty)
├── Template.rs                     # Element index card
├── package.json
├── tsconfig.json
├── CHANGELOG.md
└── README.md
```

---

## In the Land Project 🔌

`Cocoon` is the `Node.js` extension-host sidecar of the **Land** 🏞️ Code Editor.
**Rest** 🌊 compiles the `VS Code` tree; Cocoon hosts its vanilla extension host
process and supplies the initialization data and main-thread protocol plumbing
the process expects. It complements **Grove** 🌳 (`Rust`/`WASM`) as the second
extension host, together providing the two execution environments for Land's
extension system:

| Host          | Language                   | Runtime         | Isolation                                |
| ------------- | -------------------------- | --------------- | ---------------------------------------- |
| **Cocoon** 🦋 | `TypeScript`, `JavaScript` | `Node.js` child | Child-process supervision + loopback IPC |
| **Grove** 🌳  | `Rust`, `WASM`             | `WASMtime`      | Capability-based sandbox                 |

### Integration 🔗

| Consumer        | How Cocoon is Used                                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Rest** 🌊     | Provides the compiled `VS Code` output (`Target/Microsoft/VSCode/out`, including `extensionHostProcess.js` and the protocol modules) that Cocoon hosts.     |
| **Wind** 🍃     | Supplies `ResolveDefines` and build configuration helpers imported by the ESBuild configs.                                                                  |
| **Mountain** ⛰️ | Native shell that runs Cocoon as its `Node.js` extension-host sidecar; Cocoon supervises the child host and exposes `DebugServer` / telemetry when enabled. |
| **Common** 🧩   | Owns the shared build define vocabulary mirrored into Wind's `Defines.ts`.                                                                                  |
| **Grove** 🌳    | Complementary `Rust`/`WASM` extension host sharing the `VS Code` API surface.                                                                               |
| **Sky** 🌌      | Workbench whose extension-facing API is provided by the hosted vanilla extension host.                                                                      |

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
```

`pnpm run Run` starts the development watch build (`sh Source/Run.sh`).
`pnpm run prepublishOnly` runs the fatal build script: configuration files are
compiled with `Source/ESBuild.ts`, then either the esbuild pass or the optional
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

| Variable                                                                             | Purpose                                                                                |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `LAND_VSCODE_OUT`                                                                    | Root of the compiled `VS Code` tree containing `vs/.../extensionHostProcess.js`        |
| `LAND_INIT_DATA_FILE`                                                                | JSON file used as `InitData` instead of synthesizing it                                |
| `LAND_EXTENSION_DIRS`                                                                | Comma-separated extension roots to scan (defaults to the Rest `extensions/` directory) |
| `LAND_STORAGE_HOME`                                                                  | Storage root for `globalStorage` / `workspaceStorage` (default temp directory)         |
| `LAND_LOGS_DIR`                                                                      | Log directory for the extension host (default temp directory)                          |
| `LAND_ACTIVATE_EVENT`                                                                | Activation event passed to `$activateByEvent` (default `*`)                            |
| `LAND_SHIM_EXIT_AFTER_MS`                                                            | Auto-exit timer for smoke runs                                                         |
| `LAND_EXTHOST_CHILD`                                                                 | Internal child-mode flag set by the parent                                             |
| `DebugServer`                                                                        | `off`, `mountain`, `cocoon` or `both`; `DebugServerPortCocoon` defaults to `9934`      |
| `Trace`                                                                              | Tag filter for `CocoonDevLog` (`all`, `short`, or comma-separated tags)                |
| `Mend`                                                                               | `LandFixLog` mode (`off`, `short`, `long`) or tag allowlist                            |
| `Capture`, `Report`, `Emit`, `Authorize`, `Beam`, `Pipe`, `Buffer`, `Batch`, `Brand` | Telemetry gates, keys, endpoint, batching and identity                                 |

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

| Layer                     | Mechanism                                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Child Isolation**       | The extension host runs in its own child process; the parent forwards `stdout` / `stderr` and cleans up on exit or signal.                           |
| **Private IPC**           | Child IPC uses a random Unix socket in `os.tmpdir()` or a `Windows` named pipe `\\.\pipe\land-exthost-<uuid>`; the socket is removed during cleanup. |
| **Loopback Debug Server** | Binds `127.0.0.1` only and starts only when `DebugServer=cocoon` or `both`; it is never enabled by default.                                          |
| **Telemetry Gates**       | `PostHog` and `OTLP` return early when `NODE_ENV=production`; `Capture=false` is the master kill switch and `Report` / `Emit` gate each pipe.        |
| **Process Cleanup**       | `Cleanup` destroys active sockets, sends `SIGTERM` to the child, closes the server and removes the socket file on child exit, `SIGINT` or `SIGTERM`. |
| **Local Eval Surface**    | `/execute` evaluates JavaScript in the extension-host process; it is loopback-only and opt-in, and should be treated as a developer tool.            |
| **No Embedded Secrets**   | Telemetry keys and endpoints come from the environment (`Authorize`, `Beam`, `Pipe`); no credentials are hardcoded.                                  |

---

## Compatibility 🔌

Cocoon is designed to be compatible with:

| Target          | Integration                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------- |
| **Node.js**     | 24.22.3 or later (as required by `@codeeditorland/rest`)                                       |
| **Rest** 🌊     | Consumes the compiled `VS Code` tree under `Target/Microsoft/VSCode/out`                       |
| **Wind** 🍃     | Imports `ResolveDefines` and build configuration helpers at build time                         |
| **Mountain** ⛰️ | Runs as the `Node.js` extension-host sidecar; exposes `DebugServer` and telemetry when enabled |
| **Common** 🧩   | Shares the build define vocabulary through Wind's `Defines.ts`                                 |
| **Grove** 🌳    | Complementary `Rust`/`WASM` host sharing the `VS Code` API surface and activation semantics    |
| **Sky** 🌌      | Workbench whose extensions are served by the hosted vanilla extension host                     |

---

## API Reference 📖

- [Documentation Index](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/README.md) 📖
- [Architecture](https://github.com/CodeEditorLand/Cocoon/tree/Current/Documentation/GitHub/Architecture.md) -
  internal module structure, startup and data flow

- [Main Entry Point](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Bootstrap/Implementation/Cocoon/Main.ts) -
  parent / child shim, `InitData`, protocol handshake and activation
- [Debug Server](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Debug/Server.ts) -
  loopback HTTP inspection endpoints
- [Telemetry](https://github.com/CodeEditorLand/Cocoon/tree/Current/Source/Telemetry/) -
  `PostHog` and `OTLP` bridges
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
- **Grove** 🌳 - `Rust`/`WASM` extension host -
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
