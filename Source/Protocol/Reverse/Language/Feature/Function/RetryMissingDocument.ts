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
 *   and retries with doubling backoff until `BudgetMilliseconds` have elapsed
 *   or the derived attempt ceiling is spent, then rethrows the last failure.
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
 * - Bounded by the authored `Document.MissingRetry` operation class (400 ms
 *   total budget, 80 ms initial delay) and an explicit attempt ceiling derived
 *   from that budget and delay, so a frozen or non-advancing clock cannot
 *   amplify a missing document into a storm of provider FAILED log lines.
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

import { ResolveOperationClass } from "@codeeditorland/common/Generated/DecisionPolicy/DecisionPolicy.js";

const MissingDocumentPolicy = ResolveOperationClass("Document.MissingRetry");

const MissingDocumentFragment = "Unable to retrieve document from URI";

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

	BudgetMilliseconds: number = MissingDocumentPolicy.TimeoutMilliseconds,

	InitialDelayMilliseconds: number = MissingDocumentPolicy.RetryMilliseconds,

	Clock: Clock = SystemClock,
): Promise<T> {
	const Deadline = Clock.Uptime() + BudgetMilliseconds;

	const MaxAttempts = Math.max(
		1,
		Math.floor(
			BudgetMilliseconds / Math.max(1, InitialDelayMilliseconds),
		) + 1,
	);

	let DelayMilliseconds = InitialDelayMilliseconds;

	for (let Attempt = 1; ; Attempt += 1) {
		try {
			return await Invoke();
		} catch (Failure: unknown) {
			if (
				!FailureMessageOf(Failure).includes(MissingDocumentFragment) ||
				Attempt >= MaxAttempts ||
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
