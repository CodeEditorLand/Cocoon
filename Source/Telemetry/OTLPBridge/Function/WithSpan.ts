/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/WithSpan.ts: times a body and emits success/error spans.
 *
 * @module Telemetry/OTLPBridge/Function/WithSpan
 */

import type SpanAttributes from "../Type/SpanAttributes.js";

import CaptureSpan from "./CaptureSpan.js";

import NowNano from "./NowNano.js";

/**
 * Times `Body` and emits a span named `Name` on success, or `<Name>:error`
 * (without doubling an existing `:error` suffix) with an `error` attribute
 * when it throws. Rethrows the error unchanged.
 */
export default async <Result>(
	Name: string,

	Body: () => Promise<Result>,

	Attributes: SpanAttributes = [],
): Promise<Result> => {

	const StartNano = NowNano();

	try {
		const Output = await Body();

		CaptureSpan(Name, StartNano, NowNano(), Attributes);

		return Output;
	} catch (Error) {
		CaptureSpan(
			Name.endsWith(":error") ? Name : `${Name}:error`,

			StartNano,

			NowNano(),

			[
				...Attributes,

				[
					"error",

					String(
						(Error as Error | null | undefined)?.message ?? Error,
					),
				],
			],
		);

		throw Error;
	}
};
