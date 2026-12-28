/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Value/State.ts: mutable ReverseDefaults state.
 *
 * @module Protocol/ReverseDefaults/Value/State
 */

import type BridgeRuntime from "../Interface/BridgeRuntime.js";

import type LifecycleCell from "../Interface/LifecycleCell.js";

import NewLifecycleCell from "../Function/NewLifecycleCell.js";

/** Mutable module state shared by the ReverseDefaults leaves. */
const State: {

	RuntimePromise: Promise<BridgeRuntime | undefined> | undefined;

	LifecycleCell: LifecycleCell;

	PendingStorageCalls: number;

	StorageFlushWaiters: Array<() => void>;
} = {

	LifecycleCell: NewLifecycleCell(),

	PendingStorageCalls: 0,

	RuntimePromise: undefined,

	StorageFlushWaiters: [],
};

export default State;
