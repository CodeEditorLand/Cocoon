/**
 * # Cocoon/Test/Support/Observed.ts: observed MainThread call extraction.
 *
 * @module Test/Support/Observed
 *
 * ## Contract
 *
 * - `ObservedCalls(Events, Protocol) -> ObservedResult`: reads Water
 *   `Harness/Events.json` `events[]` and keeps every `Port` starting with
 *   `ExtHostRPC/MainThread`:
 *   - surface-level port `ExtHostRPC/<Shape>` -> `ShapeEvents += 1`, shape added
 *     to `Shapes`;
 *   - method-level port `ExtHostRPC/<Name>/$method` -> `MethodEvents += 1`,
 *     `[Shape, Method]` added to `Pairs`, shape added to `Shapes`.
 * - Shape names resolve through the proxy identifier aliases from VS Code
 *   `extHost.protocol.ts` (`MainThreadChatSkills` ->
 *   `MainThreadLanguageModelToolsShape`), then `<Name>` as-is, `<Name>Shape`, or
 *   `<Base>Shape<N>` for digit-suffixed names (`MainThreadChatAgents2` ->
 *   `MainThreadChatAgentsShape2`); an unresolved name is returned unchanged so
 *   the gate fails instead of dropping it.
 * - `Shapes` is sorted unique; `Pairs` is sorted unique.
 *
 * ## Limits
 *
 * - Reads only `events[].Port`; `Stack` duplicates are ignored.
 * - Does not normalize numeric-id `ExtHostRPC/<numeric id>/$method` ports (those
 *   are `ExtHost`-side frames, not `MainThread` calls).
 *
 * The implementation lives in `Test/Support/Observed/`; this module is the
 * compatibility barrel re-exporting the interface and function.
 */

export type { default as ObservedResult } from "./Observed/Interface/ObservedResult.js";

export { default as ObservedCalls } from "./Observed/Function/ObservedCalls.js";
