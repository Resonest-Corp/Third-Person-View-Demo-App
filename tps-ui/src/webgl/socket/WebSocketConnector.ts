type DataListener = (data: {
  eventType: string;
  data?: any;
  status?: any;
}) => void;

class WebSocketConnector extends EventTarget {
  private socket: WebSocket | null = null;
  private dataListeners: DataListener[] = [];
  public webSocketStatus = false;

  constructor(private url: string) {
    super();

    this.connect();
  }

  public get Socket() {
    return this.socket;
  }

  private connect() {
    this.socket = new WebSocket(this.url);

    this.socket.addEventListener("open", () => {
      console.log("WebSocket connection opened");
      this.webSocketStatus = true;
      this.dispatchOnConnectionStatusChangeEvent();
    });

    this.socket.addEventListener("message", (event) => {
      let messageData;

      try {
        messageData = JSON.parse(event.data);
      } catch (error) {
        messageData = event.data;
      }
      this.handleMessage(messageData);
    });

    this.socket.addEventListener("close", () => {
      console.warn("WebSocket connection closed");
      this.webSocketStatus = false;
      this.socket?.close();
      // Restart Connection
      setTimeout(() => {
        this.connect();
      }, 3000);
      this.dispatchOnConnectionStatusChangeEvent();
    });

    this.socket.addEventListener("error", (error) => {
      console.error("WebSocket error:", error);
      this.webSocketStatus = false;
      this.dispatchOnConnectionStatusChangeEvent();
    });
  }

  private handleMessage(data: any) {
    this.dataListeners.forEach((listener) => {
      listener(data);
    });
  }

  sendData(data: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    }
  }

  sendStringData(data: string) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(data);
    }
  }

  addDataListener(listener: DataListener) {
    this.dataListeners.push(listener);
  }

  removeDataListener(listener: DataListener) {
    this.dataListeners = this.dataListeners.filter((l) => l !== listener);
  }

  removeAllListeners() {
    this.dataListeners = [];
  }

  private dispatchOnConnectionStatusChangeEvent() {
    const onStatusChangeEvent = new CustomEvent("onConnectionStatusChange", {
      detail: {},
    });
    this.dispatchEvent(onStatusChangeEvent);
  }

  close() {
    if (this.socket) {
      this.socket.close();
    }
  }
}

export default WebSocketConnector;
