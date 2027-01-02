/**
 * # Cocoon/Test/MainThreadOwnership/Function/FlushReplyQueue.ts: flushes the ordered reply queue and its pending microtask chain.
 *
 * @module Test/MainThreadOwnership/Function/FlushReplyQueue
 */

/** Awaits the current Server reply queue and drains the trailing microtask chain. */
export default async (ReplyQueue: Promise<void>): Promise<void> => {
	await ReplyQueue;

	for (let Index = 0; Index < 8; Index++) await Promise.resolve();
};
