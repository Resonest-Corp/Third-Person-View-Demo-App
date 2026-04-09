import configparser


class ConfigReader:
    def __init__(self, filename):
        self.config = configparser.ConfigParser()
        self.config.read(filename)

    def get_paths(self):
        """
        Get the paths configuration.

        :return: A dictionary with paths configuration.
        """
        paths = {
            'bin': self.config.get('Path', 'bin'),
            'server': self.config.get('Path', 'server'),
            'imu': self.config.get('Path', 'imu'),
            'actuator': self.config.get('Path', 'actuator'),
            'stop_switch': self.config.get('Path', 'stop_switch')
        }
        return paths
