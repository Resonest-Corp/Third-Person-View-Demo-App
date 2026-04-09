import json

from websocket import create_connection

from utilities.singletone import Singleton


class WebClient(metaclass=Singleton):

    def __init__(self, uri="ws://localhost:8000/imu/"):
        self.con = create_connection(uri)
        pass

    def send(self, command):
        self.con.send(json.dumps(command))
        pass

    def close(self):
        self.con.close()
        pass
