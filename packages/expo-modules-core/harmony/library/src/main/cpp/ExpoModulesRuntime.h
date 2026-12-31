#pragma once

#include "ExpoJSIValue.h"
#include "RNOH/ArkTSTurboModule.h"
#include "RNOH/RNInstance.h"
#include <atomic>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace expo_harmony {

struct ExpoPropertyDescriptor {
  std::string name;
  bool hasGetter = true;
  bool hasSetter = false;
};

struct ExpoClassDescriptor {
  std::string name;
  bool isSharedRef = false;
  bool hasConstructor = false;
  ExpoValue constants;
  std::vector<ExpoPropertyDescriptor> properties;
  std::vector<std::string> methods;
  std::vector<std::string> syncMethods;
  std::vector<std::string> staticMethods;
  std::vector<std::string> staticSyncMethods;
  std::vector<std::string> events;
};

struct ExpoModuleDescriptor {
  std::string name;
  ExpoValue constants;
  std::vector<ExpoPropertyDescriptor> properties;
  std::vector<ExpoClassDescriptor> classes;
  std::vector<std::string> methods;
  std::vector<std::string> syncMethods;
};

struct ExpoJSRuntimeContext {
  bool isWorkletRuntime = false;
  std::atomic<bool> jsiReleased{false};
  std::mutex jsiMutex;
  facebook::jsi::Runtime* runtime = nullptr;
  std::shared_ptr<facebook::react::CallInvoker> jsInvoker;
  // Touched exclusively on this runtime's thread / under its WorkletRuntime mutex.
  // Always cleared before jsi::Runtime teardown via ExpoRuntimeLifecycleGuard /
  // ExpoRuntimeTeardownHostObject so JSI handles are never destroyed after the VM exits.
  std::unordered_map<std::string, std::shared_ptr<facebook::jsi::Object>> moduleInstances;
  std::unordered_map<long, std::shared_ptr<facebook::jsi::WeakObject>> sharedObjects;
  std::unordered_map<std::string, std::shared_ptr<facebook::jsi::Function>> classConstructors;

  void clearJSIHandles();
};

struct ExpoRuntimeState {
  std::atomic<bool> destroyed{false};
  napi_env env = nullptr;
  NapiRef arkTSRegistryRef;
  rnoh::TaskThread turboModuleThread = rnoh::TaskThread::MAIN;
  rnoh::TaskExecutor::Shared taskExecutor;
  rnoh::RNInstance::Weak rnInstance;
  std::shared_ptr<CallbackGuardRegistry> promiseGuardRegistry;

  std::string cacheDir;
  std::string documentsDir;
  std::string coreVersion;

  std::vector<ExpoModuleDescriptor> descriptorList;
  std::unordered_map<std::string, ExpoModuleDescriptor> descriptors;
  std::unordered_map<std::string, ExpoValue> viewConfigs;

  std::mutex releasedMutex;
  std::unordered_set<long> releasedObjectIds;

  std::shared_ptr<ExpoJSRuntimeContext> rnContext;
  std::mutex uiInstallMutex;
  bool uiRuntimeInstalled = false;
  std::shared_ptr<ExpoJSRuntimeContext> uiContext;

  ExpoRuntimeState(
      const rnoh::ArkTSTurboModule::Context& ctx,
      std::shared_ptr<CallbackGuardRegistry> promiseRegistry);
};

void destroyRuntimeState(const std::shared_ptr<ExpoRuntimeState>& state);

facebook::jsi::Value installModules(
    facebook::jsi::Runtime& rt,
    const std::shared_ptr<ExpoRuntimeState>& state,
    const facebook::jsi::Value* args,
    size_t count);

} // namespace expo_harmony
