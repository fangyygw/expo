cmake_minimum_required(VERSION 3.16)
project(expo_harmony)
set(CMAKE_CXX_STANDARD 20)
# An empty RNOH_APP_DIR adds RNOH/Assert.h to the system header search path on macOS.
set(RNOH_APP_DIR "${CMAKE_CURRENT_SOURCE_DIR}")
set(OH_MODULES_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../../../oh_modules")
set(RNOH "${OH_MODULES_DIR}/@rnoh/react-native-openharmony/src/main/cpp")
add_subdirectory("${RNOH}" rnoh)
add_library(rnoh_app SHARED
  PackageProvider.cpp
  "${RNOH}/RNOHAppNapiBridge.cpp"
  ExpoJSIValue.cpp
  ExpoModulesRuntime.cpp
  expo_common/EventEmitter.cpp
  expo_common/NativeModule.cpp
  expo_common/SharedObject.cpp
  expo_common/SharedRef.cpp
  expo_common/LazyObject.cpp
  expo_common/JSI/JSIUtils.cpp
  expo_common/JSI/TypedArray.cpp
  expo_common/JSI/MemoryBuffer.cpp
  expo_common/JSI/ObjectDeallocator.cpp
  expo_common/fabric/ExpoViewProps.cpp
  expo_common/fabric/ExpoViewState.cpp
  expo_common/fabric/ExpoViewEventEmitter.cpp
  expo_common/fabric/ExpoViewShadowNode.cpp
)
set_source_files_properties(expo_common/fabric/ExpoViewProps.cpp PROPERTIES COMPILE_DEFINITIONS "TARGET_OS_OSX=1")
target_include_directories(rnoh_app PRIVATE
  "${RNOH}"
  "${CMAKE_CURRENT_SOURCE_DIR}"
  "${CMAKE_CURRENT_SOURCE_DIR}/expo_common"
  "${CMAKE_CURRENT_SOURCE_DIR}/expo_common/JSI"
  "${CMAKE_CURRENT_SOURCE_DIR}/expo_common/fabric"
)
target_link_libraries(rnoh_app PUBLIC rnoh)
include(Extras.cmake)
target_compile_definitions(rnoh_app PRIVATE HERMES_V1_ENABLED)

if(EXPO_WITH_SQLITE)
add_library(expo_sqlite_engine STATIC sqlite3.c)
target_compile_definitions(expo_sqlite_engine PUBLIC SQLITE_ENABLE_SESSION SQLITE_ENABLE_PREUPDATE_HOOK SQLITE_ENABLE_FTS4 SQLITE_ENABLE_FTS3_PARENTHESIS SQLITE_ENABLE_FTS5 SQLITE_ENABLE_RTREE SQLITE_ENABLE_BYTECODE_VTAB=1 SQLITE_ENABLE_MATH_FUNCTIONS=1 SQLITE_TEMP_STORE=2 SQLITE_OMIT_LOAD_EXTENSION)
target_sources(rnoh_app PRIVATE ExpoSQLite.cpp)
target_link_libraries(rnoh_app PRIVATE expo_sqlite_engine)

endif()

if(EXPO_WITH_GL)
file(GLOB EXPO_GL_SOURCES "${CMAKE_CURRENT_SOURCE_DIR}/gl/*.cpp")
target_sources(rnoh_app PRIVATE ${EXPO_GL_SOURCES} ExpoGL.cpp)
target_include_directories(rnoh_app PRIVATE "${CMAKE_CURRENT_SOURCE_DIR}/gl")
set_source_files_properties(${EXPO_GL_SOURCES} PROPERTIES COMPILE_OPTIONS "-include;${CMAKE_CURRENT_SOURCE_DIR}/gl/pch.h")
target_link_libraries(rnoh_app PRIVATE EGL GLESv3 native_window)

endif()
