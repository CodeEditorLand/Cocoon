/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/RetryMissingDocument.ts: bounded retry for transient missing-document provider failures.
 *
 * @module Protocol/Reverse/Language/Feature/Function/RetryMissingDocument
 *
 * ## Contract
 *
 * - `RetryMissingDocument(Invoke, BudgetMilliseconds?, DelayMilliseconds?, Clock?) ->
 *   Promise<T>`: awaits `Invoke()`. When it rejects with the ext host's
 *   `Unable to retrieve document from URI` error, waits `DelayMilliseconds`
 *   and retries until `BudgetMilliseconds` have elapsed, then rethrows the
 *   last failure.
 * - Any other failure is rethrown immediately (no retry).
 *
 * ## Why
 *
 * Renderer document deltas (`$acceptDocumentsAndEditorsDelta`) travel from the
 * renderer through Wind's MessagePort bridge and Mountain's
 * `cocoon:extensionHostMessage` relay into the ext host, while provider
 * requests reach Cocoon on Mountain's faster `language:provide*` forward path.
 * When a provider request for a just-opened document overtakes the delta, the
 * ext host adapter calls `ExtHostDocuments.getDocument(resource)` before
 * `ExtHostDocumentsAndEditors` has the document and throws `Unable to retrieve
 * document from URI`. That failure is transient: the delta is already in
 * flight. Retrying the same provider request (same handle, resource,
 * position/context and cancellation token) returns the real provider result
 * once the document arrives; nothing is fabricated.
 *
 * ## Limits
 *
 * - Bounded by `BudgetMilliseconds` (default 400 ms) and an exponential delay
 *   (default 80 ms, doubling) so at most a handful of attempts are made; a
 *   missing document is never amplified into a storm of provider FAILED log
 *   lines.
 * - Retries every missing-document failure, including a provider that itself
 *   throws that message for a reason unrelated to a pending delta.
 * - Budget and retry delays come from the injected `Clock` (default
 *   `SystemClock`): the deadline uses monotonic `Uptime` so a wall-clock jump
 *   cannot extend or shorten the retry budget, and waits go through the shared
 *   `Sleep` timer. A clock that cannot schedule timers stops retrying and
 *   rethrows the last failure.
 */

import {
	Sleep,
	SystemClock,
	type Clock,
} from "@codeeditorland/common/Target/Function/Clock.js";

const MissingDocumentFragment = "Unable to retrieve document from URI";

const DefaultBudgetMilliseconds = 400;

const DefaultDelayMilliseconds = 80;

const FailureMessageOf = (Failure: unknown): string => {
	if (Failure instanceof Error) return Failure.message;

	if (
		Failure &&
		typeof Failure === "object" &&
		typeof (Failure as { message?: unknown }).message === "string"
	) {
		return (Failure as { message: string }).message;
	}

	return String(Failure);
};

export default async function RetryMissingDocument<T>(
	Invoke: () => Promise<T>,

	BudgetMilliseconds: number = DefaultBudgetMilliseconds,

	InitialDelayMilliseconds: number = DefaultDelayMilliseconds,

	Clock: Clock = SystemClock,
): Promise<T> {
	const Deadline = Clock.Uptime() + BudgetMilliseconds;

	let DelayMilliseconds = InitialDelayMilliseconds;

	for (;;) {
		try {
			return await Invoke();
		} catch (Failure: unknown) {
			if (
				!FailureMessageOf(Failure).includes(MissingDocumentFragment) ||
				Clock.Uptime() >= Deadline
			) {
				throw Failure;
			}

			const Slept = await Sleep(Clock, DelayMilliseconds);

			if (Slept !== "Elapsed") throw Failure;

			DelayMilliseconds *= 2;
		}
	}
}
