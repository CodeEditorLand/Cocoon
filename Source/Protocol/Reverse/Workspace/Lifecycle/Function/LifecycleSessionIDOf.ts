/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/Lifecycle/Function/LifecycleSessionIDOf.ts: LifecycleSessionIDOf.
 *
 * @module Protocol/Reverse/Workspace/Lifecycle/Function/LifecycleSessionIDOf
 */

// =========================================================================
// Graceful extension-host shutdown/reload.
//
// Replaces the earlier terminate routes with lifecycle-aware ones. The
// lifecycle cell lives in `Protocol/ReverseDefaults` and is reset to `Running`
// by `Main.ts` for each protocol session:
//   Running -> ShutdownRequested -> Deactivating -> Flushed -> Exited
//   Running -> Reloading -> Deactivating -> Flushed -> Exited
// `$shutdown` / `extensionHost.close` request ShutdownRequested;
// `extensionHost.reload` requests Reloading. The first accepted request sends
// one vanilla `MessageType.Terminate` frame and moves to Deactivating; a
// duplicate/retried notification while the host is already terminating or
// exited returns without sending a second frame (each activated extension is
// deactivated at most once by the vanilla `terminate` guard). When the frame
// cannot be sent (runtime classes or `RPC._protocol` unavailable) the state
// is reverted to Running and the notification rejects with
// `Cocoon:Reverse:Shutdown:Unavailable:<method>`, matching the earlier
// contract. The payload may carry `{ sessionId }` for correlation; Cocoon
// only records it in the lifecycle snapshot because the vanilla ext host
// hosts one session. Storage flush and process exit are owned by `Main.ts`
// (`WaitForExtensionHostStorageFlush` + exit gate), and relaunch/reattach
// after a reload is owned by Mountain.
// =========================================================================

/** Extracts the optional debug-session id from a lifecycle payload. */

export default (Payload: any): string | undefined => {

	const Raw =
		Payload?.sessionId ??
		Payload?.SessionId ??
		Payload?.session ??
		Payload?.id;

	return typeof Raw === "string" && Raw.length > 0 ? Raw : undefined;
};
