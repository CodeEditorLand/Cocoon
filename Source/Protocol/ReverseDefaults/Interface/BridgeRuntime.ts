/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Interface/BridgeRuntime.ts: workbench runtime classes loaded from the Rest output.
 *
 * @module Protocol/ReverseDefaults/Interface/BridgeRuntime
 */

/** Workbench runtime classes loaded from the Rest output. */
export default interface BridgeRuntime {

	readonly VSBuffer?: any;

	readonly SerializableObjectWithBuffers?: any;

	readonly MessageType?: any;

	readonly createMessageOfType?: (Type: number) => any;
}
