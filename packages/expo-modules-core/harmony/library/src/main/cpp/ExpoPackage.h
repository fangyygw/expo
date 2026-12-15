#pragma once

#include "RNOH/Package.h"
#include "ExpoSurface.h"
#include "RNOH/ArkTSTurboModule.h"
#include "RNOH/arkui/NativeNodeApi.h"
#include "RNOHCorePackage/ComponentInstances/ViewComponentInstance.h"

#ifdef EXPO_SQLITE
#include "ExpoSQLite.h"
#endif
#ifdef EXPO_GL
#include "ExpoGL.h"
#endif

namespace rnoh {
// Keep the mask and content in the same offscreen canvas. Otherwise DST_IN
// would also erase pixels in unrelated siblings below the masked subtree.
inline constexpr char maskGroup[] = "ExpoMaskGroup";
inline constexpr char maskLayer[] = "ExpoMaskLayer";
using MaskGroupDescriptor = facebook::react::ConcreteComponentDescriptor<
    facebook::react::ConcreteViewShadowNode<maskGroup>>;
using MaskLayerDescriptor = facebook::react::ConcreteComponentDescriptor<
    facebook::react::ConcreteViewShadowNode<maskLayer>>;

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
    return {facebook::react::concreteComponentDescriptorProvider<ExpoSurfaceDescriptor>(),
            facebook::react::concreteComponentDescriptorProvider<MaskGroupDescriptor>(),
            facebook::react::concreteComponentDescriptorProvider<MaskLayerDescriptor>()};
  }
  ComponentJSIBinderByString createComponentJSIBinderByName() override {
    return {{expoSurfaceName, std::make_shared<ExpoSurfaceBinder>()},
            {maskGroup, std::make_shared<BaseComponentJSIBinder>()},
            {maskLayer, std::make_shared<BaseComponentJSIBinder>()}};
  }
  ComponentNapiBinderByString createComponentNapiBinderByName() override {
    return {{expoSurfaceName, std::make_shared<BaseComponentNapiBinder>()},
            {maskGroup, std::make_shared<BaseComponentNapiBinder>()},
            {maskLayer, std::make_shared<BaseComponentNapiBinder>()}};
  }
  ComponentInstance::Shared createComponentInstance(const ComponentInstance::Context& ctx) override {
    if (ctx.componentName != maskGroup && ctx.componentName != maskLayer) return nullptr;
    auto view = std::make_shared<ViewComponentInstance>(ctx);
    ArkUI_NumberValue values[2] = {};
    values[0].i32 = ctx.componentName == maskGroup ? ARKUI_BLEND_MODE_SRC_OVER : ARKUI_BLEND_MODE_DST_IN;
    values[1].i32 = BLEND_APPLY_TYPE_OFFSCREEN;
    ArkUI_AttributeItem item{values, 2};
    NativeNodeApi::getInstance()->setAttribute(
        view->getLocalRootArkUINode().getArkUINodeHandle(), NODE_BLEND_MODE, &item);
    return view;
  }
  std::unique_ptr<TurboModuleFactoryDelegate> createTurboModuleFactoryDelegate() override {
    return std::make_unique<ExpoModuleFactory>();
  }
};
} // namespace rnoh
