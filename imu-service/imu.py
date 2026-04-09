import math
import sys
from webclient import WebClient
import openzen
import numpy as np

openzen.set_log_level(openzen.ZenLogLevel.Warning)

error, client = openzen.make_client()
if not error == openzen.ZenError.NoError:
    print ("Error while initializing OpenZen library")
    sys.exit(1)

webClient = WebClient()

error = client.list_sensors_async()

# check for events
sensor_desc_connect = None
while True:
    zenEvent = client.wait_for_next_event()

    if zenEvent.event_type == openzen.ZenEventType.SensorFound:
        print ("Found sensor {} on IoType {}".format( zenEvent.data.sensor_found.name,
            zenEvent.data.sensor_found.io_type))
        if sensor_desc_connect is None:
            sensor_desc_connect = zenEvent.data.sensor_found

    if zenEvent.event_type == openzen.ZenEventType.SensorListingProgress:
        lst_data = zenEvent.data.sensor_listing_progress
        print ("Sensor listing progress: {} %".format(lst_data.progress * 100))
        if lst_data.complete > 0:
            break
print ("Sensor Listing complete")

if sensor_desc_connect is None:
    print("No sensors found")
    sys.exit(1)

error, sensor = client.obtain_sensor(sensor_desc_connect)

if not error == openzen.ZenSensorInitError.NoError:
    print ("Error connecting to sensor")
    sys.exit(1)

print ("Connected to sensor !")

imu = sensor.get_any_component_of_type(openzen.component_type_imu)
if imu is None:
    print ("No IMU found")
    sys.exit(1)

## read bool property
error, is_streaming = imu.get_bool_property(openzen.ZenImuProperty.StreamData)
if not error == openzen.ZenError.NoError:
    print ("Can't load streaming settings")
    sys.exit(1)

print ("Sensor is streaming data: {}".format(is_streaming))

error = imu.set_int32_property(openzen.ZenImuProperty.Id, 66)
error, imu_id = imu.get_int32_property(openzen.ZenImuProperty.Id)
print("IMU ID: {}".format(imu_id))

error = imu.set_int32_property(openzen.ZenImuProperty.SamplingRate, 100)
error, freq = imu.get_int32_property(openzen.ZenImuProperty.SamplingRate)
print("Sampling rate: {}".format(freq))

### END OF IMU CONNECTION


# Initialize Calculation Data
ref_gravity = np.array([-0.9929633736610413, -0.02504929155111313, -0.04955144599080086])
imu_rotation_axis = np.array([
    -0.07759802787195846,
    -0.05639337796663855,
    -0.9953885336851609
])
cross_product_NR = np.cross(imu_rotation_axis, ref_gravity)
prev_gravity = None
filter_coefficient = 0.05
deg_z_offset = None

def CalculateCompensation(prev_gravity, gravity, t):
    # Filter Gravity Vector
    if prev_gravity is not None:
        gravity = filter_coefficient * gravity + (1 - filter_coefficient) * prev_gravity
    
    # Calculate G'
    gravity_prime = gravity - (np.dot(imu_rotation_axis, gravity) * imu_rotation_axis)

    # Calculate F
    F = cross_product_NR / np.linalg.norm(cross_product_NR)
    
    # Calculate Phi
    dot_product_FR = np.dot(gravity_prime, F)
    normalized_g_prime = np.linalg.norm(gravity_prime)
    normalized_f = np.linalg.norm(F)
    phi_rad = np.arccos(dot_product_FR / (normalized_g_prime * normalized_f))
    
    # Calculate Theta
    theta_rad = (np.pi / 2) - phi_rad
    theta_deg = np.degrees(theta_rad)
    
    return theta_deg, gravity

# start streaming data
while webClient.con.connected:
    zenEvent = client.wait_for_next_event()

    if zenEvent is None:
        continue

    # check if its an IMU sample event and if it
    # comes from our IMU and sensor component
    if zenEvent.event_type == openzen.ZenEventType.ImuData and \
        zenEvent.sensor == imu.sensor and \
        zenEvent.component.handle == imu.component.handle:

        imu_data = zenEvent.data.imu_data
        gyro = imu_data.g1
        euler = imu_data.r
        magnom = imu_data.b
        gravity = np.array(imu_data.a)
        
        if deg_z_offset == None:
              deg_z_offset = euler[2]

        heading = math.atan2(magnom[1], magnom[0]) * (180/math.pi)

        result_deg, gravity = CalculateCompensation(prev_gravity=prev_gravity, gravity=gravity, t=imu_data.timestamp)
        prev_gravity = gravity

        imu_data_ret = [euler[0], euler[1], euler[2] - deg_z_offset, heading, result_deg]

        webClient.send({
            'eventType': 'mgs_data',
            'data': imu_data_ret
        })

print ("Streaming of sensor data complete")
sensor.release()
client.close()
print("OpenZen library was closed")