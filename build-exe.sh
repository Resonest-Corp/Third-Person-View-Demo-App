#!/bin/bash

echo "Starting Python build process..."

# Navigate to the imu-service directory
echo "Changing directory to ./imu-service..."
cd ./imu-service || { echo "Error: Could not find ./imu-service directory. Exiting."; exit 1; }

# Install Python requirements
echo "Installing Python dependencies from requirements.txt..."
pip install -r requirements.txt || { echo "Error: pip install failed. Exiting."; exit 1; }

# Run PyInstaller
echo "Running PyInstaller to build the executable..."
pyinstaller --noconsole --onefile --name TPS_DEMO --distpath "../out" --add-data "dist;dist" --hidden-import server --hidden-import imu main_ui.py || { echo "Error: PyInstaller build failed. Exiting."; exit 1; }

echo "Python build process completed successfully."
echo "You can find your executable in the out/ directory."