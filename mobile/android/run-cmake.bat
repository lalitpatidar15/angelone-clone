@echo off
"D:\android-sdk\cmake\3.22.1\bin\cmake.exe" ^
  -HD:\angelone\mobile\node_modules\react-native-worklets\android ^
  -DCMAKE_SYSTEM_NAME=Android ^
  -DCMAKE_EXPORT_COMPILE_COMMANDS=ON ^
  -DCMAKE_SYSTEM_VERSION=24 ^
  -DANDROID_PLATFORM=android-24 ^
  -DANDROID_ABI=arm64-v8a ^
  -DCMAKE_ANDROID_ARCH_ABI=arm64-v8a ^
  -DANDROID_NDK=D:\android-sdk\ndk\28.2.13676358 ^
  -DCMAKE_ANDROID_NDK=D:\android-sdk\ndk\28.2.13676358 ^
  -DCMAKE_TOOLCHAIN_FILE=D:\android-sdk\ndk\28.2.13676358\build\cmake\android.toolchain.cmake ^
  -DCMAKE_MAKE_PROGRAM=D:\android-sdk\cmake\3.22.1\bin\ninja.exe ^
  -DCMAKE_LIBRARY_OUTPUT_DIRECTORY=D:\angelone\mobile\node_modules\react-native-worklets\android\build\intermediates\cxx\RelWithDebInfo\p6p281z4\obj\arm64-v8a ^
  -DCMAKE_RUNTIME_OUTPUT_DIRECTORY=D:\angelone\mobile\node_modules\react-native-worklets\android\build\intermediates\cxx\RelWithDebInfo\p6p281z4\obj\arm64-v8a ^
  -DCMAKE_BUILD_TYPE=RelWithDebInfo ^
  -DCMAKE_FIND_ROOT_PATH=D:\angelone\mobile\node_modules\react-native-worklets\android\.cxx\RelWithDebInfo\p6p281z4\prefab\arm64-v8a\prefab ^
  -BD:\angelone\mobile\node_modules\react-native-worklets\android\.cxx\RelWithDebInfo\p6p281z4\arm64-v8a ^
  -GNinja ^
  -DANDROID_STL=c++_shared ^
  -DANDROID_TOOLCHAIN=clang ^
  -DREACT_NATIVE_DIR=D:/angelone/mobile/node_modules/react-native ^
  -DIS_REANIMATED_EXAMPLE_APP=false ^
  -DWORKLETS_PROFILING=false ^
  -DWORKLETS_VERSION=0.15.0 ^
  -DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON ^
  "-DWORKLETS_FEATURE_FLAGS=[RUNTIME_TEST_FLAG:false][ENABLE_CROSS_RUNTIME_STACK_TRACES:true][IOS_DYNAMIC_FRAMERATE_ENABLED:true]" ^
  -DHERMES_V1_ENABLED=true > D:\angelone\mobile\android\cmake-out.txt 2>&1
echo EXITCODE=%ERRORLEVEL% >> D:\angelone\mobile\android\cmake-out.txt

