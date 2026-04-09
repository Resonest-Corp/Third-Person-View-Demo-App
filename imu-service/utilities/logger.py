import datetime

class FilePrinter:
    def __init__(self, filename, tag=""):
        self.filename = filename
        self.tag = tag
        self._first_open = True

    def print(self, *args, **kwargs):
        timestamp = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        # Print to the console
        print(f'[{timestamp}] | [{self.tag}] :', *args)