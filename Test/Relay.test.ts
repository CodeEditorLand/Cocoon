/**
 * # Cocoon/Test/Relay.test.ts: Mountain/Vine Relay transport gate.
 *
 * @module Test/Relay
 *
 * ## Contract
 *
 * - `RelayAddress and RelayMethod map the transport contract`: `LAND_MOUNTAIN_GRPC`
 *   overrides the address, otherwise `MOUNTAIN_GRPC_HOST`/`MOUNTAIN_GRPC_PORT`
 *   default to `127.0.0.1:50051`; the shape-aware table maps dialogs to
 *   `UserInterface.Show*`, file system to `fs.*`, commands to
 *   `executeCommand`/`registerCommand`/`unregisterCommand`/`getCommands`,
 *   terminal to `$terminal:*`/`Terminal.*`, tree views to `$tree:*`/`tree.*`,
 *   webviews to `$webview:*`/`webview.*`, SCM/QuickDiff to `$scm:*`, status
 *   bar entries to the stripped method name (`$setEntry` -> `setEntry`),
 *   output to `output.*`, workspace to
 *   `Workspace.*`/`saveAll`/`findFiles`/`findTextInFiles`, and configuration
 *   to `Configuration.Update`; ambiguous names fall back to
 *   `<Shape>.<name>`, and other methods strip the leading `$`.
 *   `RelayParameters` normalizes positional ext-host arguments into Mountain
 *   object payloads (`$readFile`/`$stat`/`$readdir`/`$mkdir`/`$delete` ->
 *   `{path, uri}`, `$writeFile` -> `{content, path, uri}`, `$rename`/`$copy`
 *   -> `{from, to}`, `$registerCommand` -> `{id}`,
 *   `$unregisterCommand` -> `{commandId, id}`, `$getCommands` -> `{}`,
 *   `$showMessage` -> `{severity, message, options, commands}`,
 *   `$showTextDocument`/`$tryShowTextDocument` -> `{uri, options, viewColumn,
 *   preserveFocus, position?, selection?, pinned?}` (0-based `position` mapped
 *   to the 1-based `viewColumn`, `-2` kept as `Beside`, active as `null`),
 *   `$startFileSearch` -> `{include, folder, exclude, maxResults}`,
 *   `$startTextSearch` -> `{pattern, folder, options}`, `$saveAll` ->
 *   `{includeUntitled}`), while dialogs and `$executeCommand` keep the
 *   positional array; a non-loopback address is refused before any socket
 *   opens.
 * - `GenericRequest/GenericResponse wire codec round-trips`: `EncodeRequest` +
 *   `Frame` + `Unframe` + `DecodeResponse` preserve request id, method,
 *   parameter, result and `RPCError {Code, Message, Data}` (including negative
 *   int32 codes); a compressed frame or truncated field is refused.
 * - `CreateRelay posts a gRPC generic request and resolves the JSON result`:
 *   with `node:http2` mocked, `CreateRelay()` opens `http://127.0.0.1:50051`
 *   with `:path /Vine.CocoonService/ProcessMountainRequest`, `content-type:
 *   application/grpc`, `te: trailers` and `x-vine-auth-token` from
 *   `VINE_AUTH_TOKEN`, sends the framed `GenericRequest` (mapped method +
 *   JSON arguments) and resolves the parsed `Result` JSON.
 * - `CreateRelay maps showTextDocument replies to the ext-host editor id`:
 *   a registered `RegisterShowTextDocumentResolver` turns the URI reply into
 *   `land-editor-<n>`; a `{success:false}` reply resolves `undefined`.
 * - `CreateRelay rejects explicit failures`: a Mountain `RPCError` frame
 *   (`Relay:Remote:<code>:<message>`), a non-zero `grpc-status` trailer
 *   (`Relay:Status:<status>:<message>`), a session error
 *   (`Relay:Connect:<message>`) and a timeout (`Relay:Timeout:...`) reject
 *   rather than resolving a silent success.
 * - `MUST` restore `process.env` and module registry after every test.
 *
 * ## Limits
 *
 * - The HTTP/2 session is mocked; no live Mountain gRPC server is contacted.
 * - TLS (`MOUNTAIN_ENABLE_TLS`) is not exercised here.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { CreateReplyRoute } from "../Source/Protocol/Reply/Interface/ReplyRoute.js";
