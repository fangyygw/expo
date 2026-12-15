#pragma once

#include "RNOH/Package.h"
#include "ExpoSurface.h"
#include "RNOH/ArkTSTurboModule.h"

#ifdef EXPO_SQLITE
#include "ExpoSQLite.h"
#endif
#ifdef EXPO_GL
#include "ExpoGL.h"
#endif

namespace rnoh {
class ExpoModulesCore final : public ArkTSTurboModule {
 public:
  explicit ExpoModulesCore(Context ctx) : ArkTSTurboModule(ctx, "ExpoModulesCore") {
    methodMap_ = {
#ifdef EXPO_GL
        {"gl", {2, expo_gl::invoke}},
#endif
#ifdef EXPO_SQLITE
        {"sqlite", {2, expo_sqlite::invoke}},
#endif
        ARK_METHOD_METADATA(describe, 0),
        ARK_METHOD_METADATA(uuid, 0),
        ARK_METHOD_METADATA(releaseObject, 1),
        ARK_METHOD_METADATA(viewConfigs, 0),
        ARK_METHOD_METADATA(directories, 0),
        ARK_METHOD_METADATA(observe, 3),
        ARK_METHOD_METADATA(invokeSync, 3),
        ARK_ASYNC_METHOD_METADATA(invoke, 3),
    };
  }
};

class ExpoModuleFactory final : public TurboModuleFactoryDelegate {
 public:
  SharedTurboModule createTurboModule(Context ctx, const std::string& name) const override {
    if (name == "ExpoModulesCore") {
      return std::make_shared<ExpoModulesCore>(ctx);
    }
    return nullptr;
  }
};

class ExpoPackage final : public Package {
 public:
  using Package::Package;
  std::vector<facebook::react::ComponentDescriptorProvider> createComponentDescriptorProviders() override {
    return {facebook::react::concreteComponentDescriptorProvider<ExpoSurfaceDescriptor>()};
  }
  ComponentJSIBinderByString createComponentJSIBinderByName() override {
    return {{expoSurfaceName, std::make_shared<ExpoSurfaceBinder>()}};
  }
  ComponentNapiBinderByString createComponentNapiBinderByName() override {
    return {{expoSurfaceName, std::make_shared<BaseComponentNapiBinder>()}};
  }
  std::unique_ptr<TurboModuleFactoryDelegate> createTurboModuleFactoryDelegate() override {
    return std::make_unique<ExpoModuleFactory>();
  }
};
} // namespace rnoh
