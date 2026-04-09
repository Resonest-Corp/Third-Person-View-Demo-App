import json
from threading import Thread
from SimpleWebSocketServer import SimpleWebSocketServer, WebSocket
from utilities.singletone import Singleton
from utilities.logger import FilePrinter


log = FilePrinter("./logs/webserver.log", "Server")


class EventManagement(metaclass=Singleton):
    event = {}
    emit = None

    def addEvent(self, event=None, func=None):
        if event is not None and func is not None:
            self.event[event] = func


clients = {
    "IMU": None,
    "TOPCAMERA": None,
    "CONSOLE": None,
    "CONSOLE_2": None,
    "ACTUATORCALIBRATION": None
}


class SimpleEcho(WebSocket):
    eventManagement = EventManagement()
    event = eventManagement.event

    def emit(self, event, data):
        if event == "mgs_data":
            # Guard clause
            if not clients['CONSOLE']:
                return

            clients['CONSOLE'].sendMessage(json.dumps(
                {"eventType": event, "data": data}))
            
            if not clients['CONSOLE_2']:
                return
            clients['CONSOLE_2'].sendMessage(json.dumps(
                {"eventType": event, "data": data}))
            
        elif event == "top_camera_data":
            # Guard clause
            if not clients['CONSOLE']:
                return
            clients['CONSOLE'].sendMessage(json.dumps(
                {"eventType": event, "data": data}))

    def handleMessage(self):
        try:
            data = json.loads(self.data)
            event_name = data.get("eventType")
            func = self.event.get(event_name)
            if func is not None:
                value = data.get("data")
                if (value is None):
                    value = data.get("status")
                func(value, self.emit)
        except Exception as e:
            log.print(e)

    def handleConnected(self):
        path = self.request.path.lower()

        def connect_client(client_type, client_name):
            if clients[client_type]:
                log.print(f"{client_name} already exist! Abort new connection")
                return self.close()

            log.print(f"{client_name} Client connected!")
            clients[client_type] = self

        if "imu" in path:
            connect_client("IMU", "IMU")
        elif "console" in path:
            if clients["CONSOLE"] is None:
                connect_client("CONSOLE", "Console")
            elif clients["CONSOLE_2"] is None:
                connect_client("CONSOLE_2", "Console_2")
        elif "top_camera" in path:
            connect_client("TOPCAMERA", "TopCamera")
        elif "actuator_calibration" in path:
            connect_client("ACTUATORCALIBRATION", "ActuatorCalibration")
        else:
            # Disconnect unknown type of client
            log.print("Unknown client type found. Disconnecting this client!")
            self.close()

    #
    def handleClose(self):
        for name, client in clients.items():
            if not client:
                continue
            if self.address == client.address:
                log.print(f"{name} Disconnected")
                clients[name] = None
                break


class WebServer:
    serv = None

    def server(self):
        self.serv = SimpleWebSocketServer('0.0.0.0', 8000, SimpleEcho)
        self.serv.serveforever()

    def start(self):
        Thread(target=self.server).start()
        log.print("server started")

    def stop(self):
        self.serv.close()
