# THIRD PERSON VIEW DEMO APPLICATION

## Hardware Connection
Requires
+ Camera with IMU attached to the top of it

Connect both IMU and Camera USB cable to PC.
If the Laptop has webcam, and you run into some issues with make USB camera show up. Kindly disable the built-in webcam (Usually there is a keyboard shortcut to do it, check with laptop brand).

## Software
+ Node JS v18+
+ Python 3.11

## Build

Build webview
```bash
./build-webview.sh
```

Build .exe
```bash
./build-exe.sh
```
Build output is available in 
```
./out/TPS_DEMO.exe
```

## Run
+ Run `./out/TPS_DEMO.exe`
+ Click Step 1 - To activate websocket server
+ Click Step 2 - To activate IMU capturing
+ Click Step 3 - To show window for Camera view

## Runtime Adjustment
+ On windows for Camera View, on top left menu, you may select Main Camera or Top Camera view. Selection can be changed at anytime.

+ On bottom right menu, you can press a button labelled `TPS`, to toggle Third Person View On or Off.

Note: When starting the camera view for the first time, it will take a bit before the IMU data starts coming in