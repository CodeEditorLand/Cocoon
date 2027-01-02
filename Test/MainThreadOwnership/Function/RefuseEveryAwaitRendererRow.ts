/**
 * # Cocoon/Test/MainThreadOwnership/Function/RefuseEveryAwaitRendererRow.ts: negative control proving every stock-owned AwaitRenderer row is refused without a renderer sink and no MountainForward=false row is forwarded.
 *
 * @module Test/MainThreadOwnership/Function/RefuseEveryAwaitRendererRow
 */

import { expect } from "vitest";

import { MainThreadMethodRows } from "../../../Source/Protocol/Generated/MainThreadProtocol.js";

import { MainThreadOwnershipCounts } from "../../../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

import ReplyRoutingSnapshot from "../../../Source/Protocol/Reply/Function/ReplyRoutingSnapshot.js";

import ResolveReplyDisposition from "../../../Source/Protocol/Reply/Function/ResolveReplyDisposition.js";

import ResolveReplyRoute from "../../../Source/Protocol/Reply/Function/ResolveSurfaceReplyRoute.js";

import SetRendererRelayAvailable from "../../../Source/Protocol/Reply/Function/SetRendererRelayAvailable.js";

/** Assert the reply disposition refuses every AwaitRenderer row without a sink and answers all with one. */
export default (): void => {
	const Previous = (ReplyRoutingSnapshot() as any).RendererRelayAvailable;

	try {
		SetRendererRelayAvailable(false);

		let Refused = 0;

		for (const Row of Object.values(MainThreadMethodRows)) {
			expect(Row.MountainForward, `${Row.Shape}/${Row.Method}`).toBe(
				false,
			);

			const Route = ResolveReplyRoute(
				`ExtHostRPC/${Row.Shape}`,

				Row.Method,
			);

			const Disposition = ResolveReplyDisposition(Route);

			if (Row.StockReply === "AwaitRenderer") {
				expect(Disposition, `${Row.Shape}/${Row.Method}`).toBe(
					"RefuseNoRenderer",
				);

				Refused += 1;
			} else {
				expect(Disposition, `${Row.Shape}/${Row.Method}`).toBe(
					"Answer",
				);
			}
		}

		expect(Refused).toBe(MainThreadOwnershipCounts.AwaitRendererRows);

		SetRendererRelayAvailable(true);

		for (const Row of Object.values(MainThreadMethodRows)) {
			const Route = ResolveReplyRoute(
				`ExtHostRPC/${Row.Shape}`,

				Row.Method,
			);

			expect(
				ResolveReplyDisposition(Route),
				`${Row.Shape}/${Row.Method}`,
			).toBe("Answer");
		}
	} finally {
		SetRendererRelayAvailable(Previous);
	}
};
