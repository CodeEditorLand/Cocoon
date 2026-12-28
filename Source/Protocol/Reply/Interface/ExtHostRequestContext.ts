/**
 * # Cocoon/Source/Protocol/Reply/Interface/ExtHostRequestContext.ts: correlation context for the ext-host request being dispatched.
 *
 * @module Protocol/Reply/Interface/ExtHostRequestContext
 */

/** Correlation context for the ext-host RPC request currently being dispatched. */
export interface ExtHostRequestContext {

	readonly RequestID: number;

	readonly Generation: number;

	readonly MessageType: number;

	readonly Method: string;

	readonly RPCID?: number;

	readonly Shape?: string;
}
