/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/TaskFlowProviderRef.ts: TaskFlowProviderRef.
 *
 * @module Protocol/Reverse/Contract/Interface/TaskFlowProviderRef
 */

// =========================================================================
// Task provider flow.
//
// The vanilla `ExtHostTask` proxy owns `$provideTasks`, `$resolveTask`,
// `$onWillStartTask`, `$onDidStartTask`, `$onDidStartTaskProcess`,
// `$onDidEndTaskProcess` and `$OnDidEndTask` (capital `O`). The MainThread
// task APIs (`$fetchTasks`, `$executeTask`, `$getTaskExecution`,
// `$terminateTask`, `$createTaskId`, `$registerTaskProvider`, ...) live on
// Mountain's side and are not methods of `ExtHostTask`; the legacy
// `ExtHostTaskService$*` reverse names therefore adapt to the ext-host side
// of the same state machine: fetch invokes `$provideTasks` for every
// registered provider and merges the DTOs, execute emits the start events,
// and terminate emits the end event.
// =========================================================================

/** One task provider reference carried by a reverse payload or Relay. */

export default interface TaskFlowProviderRef {

	readonly Handle: number;

	readonly Type: string;
}
