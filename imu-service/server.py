import json
import os
import socket
from webserver import EventManagement, WebServer

event = EventManagement()
server = WebServer()


def isConnected():
    try:
        sock = socket.create_connection(("www.google.com", 80))
        if sock is not None:
            sock.close
        return True
    except OSError:
        pass
    return False


def mgs_data(data, emit):
    emit('mgs_data', data)
    
def top_camera_data(data, emit):
    emit('top_camera_data', data)

def stop_data(data, emit):
    emit('stop_data', data)

def raw_data(data, emit):
    emit('raw_data', data)

def actuator_calibration_data(data, emit):
    save_directory = os.path.expanduser("~/Documents/GitHub/RCE-Excavator-Minimal/out/RCE-Excavator-Minimal-linux-x64")
    try:
        # Ensure the directory exists. The 'exist_ok=True' argument prevents
        # an error from being raised if the directory is already there.
        os.makedirs(save_directory, exist_ok=True)

        filename = "actuator.config.json"
        
        # Construct the full path to the file.
        filepath = os.path.join(save_directory, filename)

        # Open the file in write mode and save the data as JSON.
        # The 'with' statement ensures the file is automatically closed.
        # 'indent=4' formats the JSON for easy readability.
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=4)

        # Report success using the provided emit function.
        success_message = f"✅ Calibration data successfully saved to: {filepath}"
        print(success_message)

    except (IOError, TypeError) as e:
        # Handle errors related to file I/O or data that can't be serialized to JSON.
        error_message = f"❌ Error saving calibration data: {e}"
        print(error_message)


event.addEvent(event='mgs_data', func=mgs_data)
event.addEvent(event='stop_data', func=stop_data)
event.addEvent(event='raw_data', func=raw_data)
event.addEvent(event='top_camera_data', func=top_camera_data)
event.addEvent(event='actuator_calibration_data', func=actuator_calibration_data)

server.start()
