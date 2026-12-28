/**
 * # Cocoon/Source/Protocol/RunLog.ts: run-scoped extension-host log segmentation.
 *
 * @module Protocol/RunLog
 *
 * ## Contract
 *
 * - `ResolveLogsDirectory(InitData, Environment?) -> string`: resolves the
 *   absolute logs root from `InitData.logsLocation` (URI component record,
 *   `file:` URL or plain path), falling back to `LAND_LOGS_DIR` then
 *   `<tmp>/land-exthost-logs`.
 * - `CreateRunIdentity(Options?) -> RunIdentity`: derives `RunID`
 *   (`<UTC compact stamp>-<pid>`), ISO `StartedAt`, local spdlog-compatible
 *   `LocalTimestamp`, `ProcessID` and `ParentProcessID`.
 * - `BuildRunHeader(Run, LogPath) -> string`: one spdlog-shaped
 *   `[info] [land-run] runID=... pid=... parentPID=... startedAt=... logPath=...`
 *   line terminated by `\n`.
 * - `PrepareRunLog(InitData, Options?) -> RunLogRecord`: creates
 *   `<logs>/runs/<runID>/exthost.log` with the run header, writes
 *   `<logs>/runs/<runID>/run.json` and atomically publishes
 *   `<logs>/exthost-run.json`; existing run directories are never truncated.
 * - `RewriteExthostLoggerResource(Resource, Run)`: redirects only
 *   `exthost.log`, `remoteexthost.log` and `workerexthost.log` resources to
 *   the run directory; extension/output loggers stay in the shared logs root.
 * - `InstallRunScopedExtensionHostLog(Out, Run, Load) -> Promise<boolean>`:
 *   patches the upstream Node `ExtHostLoggerService.doCreateLogger` before
 *   `extensionHostProcess.js` is imported so the redirected logger is created
 *   with `donotRotate: true`; upstream source stays untouched.
 *
 * ## Limits
 *
 * - Only the in-process Cocoon host (`CocoonInProcess`) installs the patch;
 *   `Child`, `Stdio` and `WebWorker` hosting variants keep the shared rotating
 *   log until their own entry modules call `InstallRunScopedExtensionHostLog`.
 * - A single run's log is bounded by spdlog's non-rotating 30 MB file size;
 *   a larger run still truncates at the spdlog cap.
 */

export type { default as RunIdentity } from "./RunLog/Interface/RunIdentity.js";

export type { default as RunLogRecord } from "./RunLog/Interface/RunLogRecord.js";

export { default as ResolveLogsDirectory } from "./RunLog/Function/ResolveLogsDirectory.js";

export {
	default as CreateRunIdentity,
	FormatLocalTimestamp,
	FormatUTCStamp,
} from "./RunLog/Function/CreateRunIdentity.js";

export type { CreateRunIdentityOptions } from "./RunLog/Function/CreateRunIdentity.js";

export { default as BuildRunHeader } from "./RunLog/Function/BuildRunHeader.js";

export { default as PrepareRunLog } from "./RunLog/Function/PrepareRunLog.js";

export {
	default as RewriteExthostLoggerResource,
	type RewriteOutcome,
} from "./RunLog/Function/RewriteExthostLoggerResource.js";

export {
	default as InstallRunScopedExtensionHostLog,
	type LoadModule,
} from "./RunLog/Function/InstallRunScopedExtensionHostLog.js";
