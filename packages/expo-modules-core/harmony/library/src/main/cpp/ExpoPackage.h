#pragma once

#include "RNOH/Package.h"
#include "ExpoCppRegistry.h"
#include "ExpoModulesRuntime.h"
#include "ExpoSurface.h"
#include "RNOH/ArkTSTurboModule.h"
#include "RNOH/arkui/NativeNodeApi.h"
#include "RNOHCorePackage/ComponentInstances/ViewComponentInstance.h"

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
  explicit ExpoModulesCore(Context ctx)
      : ArkTSTurboModule(ctx, "ExpoModulesCore"),
        m_runtimeState(std::make_shared<expo_harmony::ExpoRuntimeState>(
            m_ctx, m_promiseGuardRegistry)) {
    methodMap_ = {
        {"installModules",
         {0,
          [](facebook::jsi::Runtime& rt,
             facebook::react::TurboModule& turboModule,
             const facebook::jsi::Value* args,
             size_t count) {
            return expo_harmony::installModules(
                rt, static_cast<ExpoModulesCore&>(turboModule).runtimeState(), args, count);
          }}},
        ARK_METHOD_METADATA(uuid, 0),
        ARK_METHOD_METADATA(releaseObject, 1),
        ARK_METHOD_METADATA(observe, 3),
    };
  }

  std::shared_ptr<expo_harmony::ExpoRuntimeState> runtimeState() const {
    return m_runtimeState;
  }

  ~ExpoModulesCore() noexcept override {
    expo_harmony::destroyRuntimeState(m_runtimeState);
  }

 private:
  std::shared_ptr<expo_harmony::ExpoRuntimeState> m_runtimeState;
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
    return {{expoSurfaceName, std::make_shared<ExpoSurfaceNapiBinder>()},
            {maskGroup, std::make_shared<BaseComponentNapiBinder>()},
            {maskLayer, std::make_shared<BaseComponentNapiBinder>()}};
  }
  EventEmitRequestHandlers createEventEmitRequestHandlers() override {
    return {std::make_shared<ExpoSurfaceEventEmitRequestHandler>()};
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
