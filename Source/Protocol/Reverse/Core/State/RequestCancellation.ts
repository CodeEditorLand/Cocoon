/**
 * # Cocoon/Source/Protocol/Reverse/Core/State/RequestCancellation.ts: RequestCancellation.
 *
 * @module Protocol/Reverse/Core/State/RequestCancellation
 */

import { AsyncLocalStorage } from "node:async_hooks";

import type ReverseCancellationToken from "../../Contract/Interface/ReverseCancellationToken.js";

/** Request-scoped cancellation token for the currently running reverse route. */

const RequestCancellation = new AsyncLocalStorage<ReverseCancellationToken>();

export default RequestCancellation;
