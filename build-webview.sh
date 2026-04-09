#!/bin/bash

echo "Starting build process..."

# Navigate to the tps-ui directory
echo "Changing directory to ./tps-ui..."
cd ./tps-ui || { echo "Error: Could not find ./tps-ui directory. Exiting."; exit 1; }

# Run npm install
echo "Running npm install to ensure dependencies are up to date..."
npm install || { echo "Error: npm install failed. Exiting."; exit 1; }

# Run the build
echo "Running vite:build..."
npm run vite:build || { echo "Error: npm run vite:build failed. Exiting."; exit 1; }

# Verify the dist folder was actually created
if [ ! -d "dist" ]; then
  echo "Error: The dist directory was not found after the build. Exiting."
  exit 1
fi

# Copy the dist folder to the imu-service directory
echo "Copying the dist folder to ../imu-service/..."

# Create the destination directory if it doesn't already exist to prevent copy errors
mkdir -p ../imu-service/

# Copy the folder recursively (-r)
cp -r dist ../imu-service/ || { echo "Error: Failed to copy the dist directory. Exiting."; exit 1; }

echo "Build and copy process completed successfully."