// Minimal MessageType fixture matching Rest wire bytes.
export const MessageType = { Initialized: 0, Ready: 1, Terminate: 2 };

export function isMessageOfType(message, type) {

	if (!message || message.buffer.length !== 1) return false;

	const byte = message.buffer[0];

	if (type === MessageType.Initialized) return byte === 1;

	if (type === MessageType.Ready) return byte === 2;

	if (type === MessageType.Terminate) return byte === 3;

	return false;
}
