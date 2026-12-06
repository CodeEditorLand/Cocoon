/**
 * @module Services/Window/OutputChannel
 * @description
 * Output channel creation for the Window service.
 * Returns a proxy object backed by Mountain gRPC notifications.
 *
 * Source: src/vs/workbench/api/common/extHostOutputService.ts
 *
 * TODO(EFX-30): Convert Effect.gen → async/await when callers migrate.
 */

import type * as VSCode from "vscode";

/**
 * Create an output channel proxy backed by Mountain gRPC notifications.
 *
 * Notifies Mountain to create the output channel (Sky renders it) and returns
 * a proxy that forwards all mutations via fire-and-forget notifications.
 *
 * @param MountainClient - gRPC client with sendNotification support
 * @param Logger - Logger for info output
 * @param Name - Display name for the output channel
 */
export const CreateOutputChannel = (
	MountainClient: {
		sendNotification: (method: string, params: unknown) => Promise<void>;
	},

	Logger: {
		Info: (Message: string, ...Data: unknown[]) => Promise<void>;
	},

	Name: string,
): Promise<VSCode.OutputChannel> =>
	async function () {
		const ChannelID = `output-${crypto.randomUUID()}`;

		await Logger.Info(
			`[WindowService] Creating output channel: ${Name} (${ChannelId})`,
		);

		// Notify Mountain to create the output channel (Sky renders it)
		try {
			await MountainClient.sendNotification("output.create", {
				id: ChannelID,
				name: Name,
			});
		} catch {
			throw new Error("Failed to create output channel");
		}

		// Return output channel proxy forwarding mutations to Mountain
		const Channel: VSCode.OutputChannel = {
			name: Name,

			append(Value: string): void {
				MountainClient.sendNotification("output.append", {
					channel: ChannelID,
					value: Value,
				}).catch(() => {});
			},

			appendLine(Value: string): void {
				MountainClient.sendNotification("output.appendLine", {
					channel: ChannelID,
					value: Value,
				}).catch(() => {});
			},

			clear(): void {
				MountainClient.sendNotification("output.clear", {
					channel: ChannelID,
				}).catch(() => {});
			},

			show(
				_ColumnOrPreserveFocus?: boolean | VSCode.ViewColumn,

				_PreserveFocus?: boolean,
			): void {
				MountainClient.sendNotification("output.show", {
					channel: ChannelID,
				}).catch(() => {});
			},

			hide(): void {
				MountainClient.sendNotification("output.show", {
					channel: ChannelID,
					visible: false,
				}).catch(() => {});
			},

			dispose(): void {
				MountainClient.sendNotification("output.dispose", {
					channel: ChannelID,
				}).catch(() => {});
			},

			replace(_Value: string): void {
				MountainClient.sendNotification("output.replace", {
					channel: ChannelID,
					value: _Value,
				}).catch(() => {});
			},
		};

		return Channel;
	};
