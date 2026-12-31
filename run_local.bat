@echo off
cd D:\angelone\mobile
SET ANDROID_HOME=D:\android-sdk
SET PATH=D:\android-sdk\platform-tools;%PATH%
echo Starting React Native server...
echo.
echo ANDROID_HOME: %ANDROID_HOME%
echo.
npx react-native start