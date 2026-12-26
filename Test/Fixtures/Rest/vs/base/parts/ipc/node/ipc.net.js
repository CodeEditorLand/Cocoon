// Minimal NodeSocket fixture wrapping a net.Socket.
export class NodeSocket {

	constructor(socket, name) {
		this.socket = socket;

		this.name = name;
	}

	onData(listener) {
		this.socket.on("data", (chunk) => listener(chunk));
	}

	write(buffer) {
		this.socket.write(buffer);
	}
}
