import sys
import os
import threading
import http.server
import socketserver
from PyQt6.QtWidgets import (QApplication, QMainWindow, QPushButton, QVBoxLayout, 
                             QHBoxLayout, QWidget, QLabel, QTextEdit, QGroupBox)
from PyQt6.QtCore import Qt, QProcess, QUrl
from PyQt6.QtWebEngineWidgets import QWebEngineView
from PyQt6.QtWebEngineCore import QWebEnginePage

def get_resource_path(relative_path):
    """ Get the absolute path to a resource, works for dev and for PyInstaller """
    if hasattr(sys, '_MEIPASS'):
        # PyInstaller extracts data files to a temporary folder in sys._MEIPASS
        return os.path.join(sys._MEIPASS, relative_path)
    return os.path.join(os.path.abspath(os.path.dirname(__file__)), relative_path)

# --- Local HTTP Server for the Vite /dist folder ---
class DistServerThread(threading.Thread):
    def __init__(self, port, dist_directory):
        super().__init__(daemon=True)
        self.port = port
        self.dist_directory = dist_directory
        self.httpd = None

    def run(self):
        class Handler(http.server.SimpleHTTPRequestHandler):
            def __init__(self, *args, directory=None, **kwargs):
                super().__init__(*args, directory=directory, **kwargs)
                
            def log_message(self, format, *args):
                pass

        handler_with_dir = lambda *args, **kwargs: Handler(*args, directory=self.dist_directory, **kwargs)
        self.httpd = socketserver.TCPServer(("127.0.0.1", self.port), handler_with_dir)
        self.httpd.serve_forever()

    def stop(self):
        if self.httpd:
            self.httpd.shutdown()
            self.httpd.server_close()

# --- The separate, maximized Dashboard Window ---
class DashboardWindow(QMainWindow):
    def __init__(self, url):
        super().__init__()
        self.setWindowTitle("Camera Interface")
        
        self.webview = QWebEngineView()
        self.webview.page().featurePermissionRequested.connect(self.handle_permission_request)
        
        self.setCentralWidget(self.webview)
        self.webview.setUrl(QUrl(url))

    def handle_permission_request(self, url, feature):
        if feature in (QWebEnginePage.Feature.MediaVideoCapture, QWebEnginePage.Feature.MediaAudioCapture):
            self.webview.page().setFeaturePermission(url, feature, QWebEnginePage.PermissionPolicy.PermissionGrantedByUser)
        else:
            self.webview.page().setFeaturePermission(url, feature, QWebEnginePage.PermissionPolicy.PermissionDeniedByUser)

# --- The Main Compact Control Panel ---
class RobotControlUI(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Third Person Control Interface")
        self.setFixedSize(350, 550)

        self.server_process = QProcess()
        self.imu_process = QProcess()
        
        self.server_process.stateChanged.connect(self.handle_server_state)
        self.imu_process.stateChanged.connect(self.handle_imu_state)
        
        self.dist_port = 8080
        self.http_server_thread = None
        self.dashboard_window = None

        main_widget = QWidget()
        self.main_layout = QVBoxLayout(main_widget)
        self.main_layout.setContentsMargins(10, 10, 10, 10)
        self.setCentralWidget(main_widget)

        self.build_vertical_stepper()
        self.build_logger()

    def build_vertical_stepper(self):
        stepper_group = QGroupBox("Initialization Sequence")
        stepper_layout = QVBoxLayout()
        stepper_layout.setSpacing(15)

        # Step 1
        step1_layout = QVBoxLayout()
        self.step1_btn = QPushButton("Start Server")
        self.step1_btn.setFixedHeight(40)
        self.step1_btn.clicked.connect(self.run_server)
        self.server_indicator = self.create_indicator()
        
        step1_header = QHBoxLayout()
        step1_header.addWidget(self.server_indicator)
        step1_header.addWidget(QLabel("Step 1: Backend"))
        step1_header.addStretch()
        
        step1_layout.addLayout(step1_header)
        step1_layout.addWidget(self.step1_btn)

        # Step 2
        step2_layout = QVBoxLayout()
        self.step2_btn = QPushButton("Start IMU")
        self.step2_btn.setFixedHeight(40)
        self.step2_btn.clicked.connect(self.run_imu)
        self.imu_indicator = self.create_indicator()
        
        step2_header = QHBoxLayout()
        step2_header.addWidget(self.imu_indicator)
        step2_header.addWidget(QLabel("Step 2: Sensors"))
        step2_header.addStretch()
        
        step2_layout.addLayout(step2_header)
        step2_layout.addWidget(self.step2_btn)

        # Step 3
        step3_layout = QVBoxLayout()
        self.step3_btn = QPushButton("Open Dashboard Window")
        self.step3_btn.setFixedHeight(45)
        self.step3_btn.setStyleSheet("background-color: #2196F3; color: white; font-weight: bold;")
        self.step3_btn.clicked.connect(self.open_dashboard)
        
        step3_header = QHBoxLayout()
        step3_header.addWidget(QLabel("Step 3: Interface"))
        step3_header.addStretch()
        
        step3_layout.addLayout(step3_header)
        step3_layout.addWidget(self.step3_btn)

        stepper_layout.addLayout(step1_layout)
        stepper_layout.addLayout(step2_layout)
        stepper_layout.addLayout(step3_layout)
        
        stepper_group.setLayout(stepper_layout)
        self.main_layout.addWidget(stepper_group)

    def build_logger(self):
        log_group = QGroupBox("System Logs")
        log_layout = QVBoxLayout()
        
        self.system_log = QTextEdit()
        self.system_log.setReadOnly(True)
        self.system_log.setStyleSheet("background-color: #1e1e1e; color: #00ff00; font-family: monospace; font-size: 10px;")
        
        log_layout.addWidget(self.system_log)
        log_group.setLayout(log_layout)
        
        self.main_layout.addWidget(log_group)

    def create_indicator(self):
        indicator = QLabel()
        indicator.setFixedSize(14, 14)
        indicator.setStyleSheet("background-color: red; border-radius: 7px; border: 1px solid black;")
        return indicator

    def run_server(self):
        if self.server_process.state() == QProcess.ProcessState.NotRunning:
            self.system_log.append("[SYSTEM] Starting backend...")
            
            # Route to the hidden CLI commands if compiled
            if getattr(sys, 'frozen', False):
                self.server_process.start(sys.executable, ["--server"])
            else:
                self.server_process.start(sys.executable, ["server.py"])
                
            self.server_process.readyReadStandardOutput.connect(
                lambda: self.system_log.append(f"[SERVER] {self.server_process.readAllStandardOutput().data().decode().strip()}")
            )
            self.server_process.readyReadStandardError.connect(
                lambda: self.system_log.append(f"[SERVER ERR] {self.server_process.readAllStandardError().data().decode().strip()}")
            )

    def run_imu(self):
        if self.imu_process.state() == QProcess.ProcessState.NotRunning:
            self.system_log.append("[SYSTEM] Starting IMU...")
            
            if getattr(sys, 'frozen', False):
                self.imu_process.start(sys.executable, ["--imu"])
            else:
                self.imu_process.start(sys.executable, ["imu.py"])
                
            self.imu_process.readyReadStandardOutput.connect(
                lambda: self.system_log.append(f"[IMU] {self.imu_process.readAllStandardOutput().data().decode().strip()}")
            )
            self.imu_process.readyReadStandardError.connect(
                lambda: self.system_log.append(f"[IMU ERR] {self.imu_process.readAllStandardError().data().decode().strip()}")
            )

    def open_dashboard(self):
        # Dynamically find the dist folder whether running locally or extracted in the .exe
        dist_path = get_resource_path("dist")
        
        if not os.path.exists(dist_path):
            self.system_log.append(f"[ERROR] Could not find dist folder at {dist_path}")
            return

        if self.http_server_thread is None:
            self.system_log.append(f"[SYSTEM] Starting local HTTP server on port {self.dist_port}...")
            self.http_server_thread = DistServerThread(self.dist_port, dist_path)
            self.http_server_thread.start()

        if self.dashboard_window is None:
            self.dashboard_window = DashboardWindow(f"http://127.0.0.1:{self.dist_port}")
        
        self.dashboard_window.showMaximized()

    def handle_server_state(self, state):
        if state == QProcess.ProcessState.Running:
            self.server_indicator.setStyleSheet("background-color: #00FF00; border-radius: 7px; border: 1px solid black;")
            self.step1_btn.setText("Server Running")
        else:
            self.server_indicator.setStyleSheet("background-color: red; border-radius: 7px; border: 1px solid black;")
            self.step1_btn.setText("Restart Server")

    def handle_imu_state(self, state):
        if state == QProcess.ProcessState.Running:
            self.imu_indicator.setStyleSheet("background-color: #00FF00; border-radius: 7px; border: 1px solid black;")
            self.step2_btn.setText("IMU Running")
        else:
            self.imu_indicator.setStyleSheet("background-color: red; border-radius: 7px; border: 1px solid black;")
            self.step2_btn.setText("Restart IMU")

    def closeEvent(self, event):
        if self.dashboard_window is not None:
            self.dashboard_window.close()
            
        if self.server_process.state() != QProcess.ProcessState.NotRunning:
            self.server_process.kill()
            self.server_process.waitForFinished(1000)
            
        if self.imu_process.state() != QProcess.ProcessState.NotRunning:
            self.imu_process.kill()
            self.imu_process.waitForFinished(1000)
            
        if self.http_server_thread:
            self.http_server_thread.stop()
            
        super().closeEvent(event)

if __name__ == "__main__":
    # Internal router for PyInstaller background processes
    if len(sys.argv) > 1:
        if sys.argv[1] == "--server":
            import server
            sys.exit(0)
        elif sys.argv[1] == "--imu":
            import imu
            sys.exit(0)
            
    app = QApplication(sys.argv)
    window = RobotControlUI()
    window.show()
    sys.exit(app.exec())