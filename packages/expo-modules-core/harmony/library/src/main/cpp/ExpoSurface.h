#pragma once
#include "ExpoJSIValue.h"
#include "RNOH/BaseComponentJSIBinder.h"
#include "RNOH/BaseComponentNapiBinder.h"
#include "RNOH/EventEmitRequestHandler.h"
#include "fabric/ExpoViewEventEmitter.h"
#include "fabric/ExpoViewProps.h"
#include "fabric/ExpoViewState.h"
#include <react/renderer/components/view/ConcreteViewShadowNode.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>
#include <react/renderer/core/ConcreteState.h>
#include <cmath>
#include <memory>

namespace rnoh {
inline constexpr char expoSurfaceName[] = "ExpoSurface";
using ExpoSurfaceNode = facebook::react::ConcreteViewShadowNode<
    expoSurfaceName,
    expo::ExpoViewProps,
    expo::ExpoViewEventEmitter,
    expo::ExpoViewState>;

class ExpoSurfaceDescriptor final
    : public facebook::react::ConcreteComponentDescriptor<ExpoSurfaceNode> {
 public:
  using ConcreteComponentDescriptor::ConcreteComponentDescriptor;

  void adopt(facebook::react::ShadowNode& shadowNode) const override {
    auto* node = dynamic_cast<ExpoSurfaceNode*>(&shadowNode);
    if (node != nullptr) {
      const auto state = node->getStateData();
      const auto& sharedProps = node->getProps();
      auto& style = const_cast<facebook::yoga::Style&>(
          static_cast<const facebook::react::ViewProps&>(*sharedProps).yogaStyle);
      bool propsStyleChanged = false;

      if (!std::isnan(state._styleWidth)) {
        style.setDimension(
            facebook::yoga::Dimension::Width,
            facebook::yoga::StyleSizeLength::points(state._styleWidth));
        propsStyleChanged = true;
      }
      if (!std::isnan(state._styleHeight)) {
        style.setDimension(
            facebook::yoga::Dimension::Height,
            facebook::yoga::StyleSizeLength::points(state._styleHeight));
        propsStyleChanged = true;
      }
      if (propsStyleChanged) {
        node->updateYogaProps();
      }

      float width = state._width;
      float height = state._height;
      if (!std::isnan(width) || !std::isnan(height)) {
        auto widthProp = style.dimension(facebook::yoga::Dimension::Width);
        auto heightProp = style.dimension(facebook::yoga::Dimension::Height);
        if (widthProp.value().isDefined()) {
          width = widthProp.value().unwrap();
        }
        if (heightProp.value().isDefined()) {
          height = heightProp.value().unwrap();
        }
        node->setSize({width, height});
      }
    }
    ConcreteComponentDescriptor::adopt(shadowNode);
  }
};

class ExpoSurfaceBinder final : public BaseComponentJSIBinder {
 protected:
  facebook::jsi::Object createNativeProps(facebook::jsi::Runtime& rt) override {
    auto props = BaseComponentJSIBinder::createNativeProps(rt);
    props.setProperty(rt, "expoName", true);
    props.setProperty(rt, "expoProps", true);
    props.setProperty(rt, "expoViewId", true);
    return props;
  }

  facebook::jsi::Object createDirectEventTypes(facebook::jsi::Runtime& rt) override {
    auto events = BaseComponentJSIBinder::createDirectEventTypes(rt);
    events.setProperty(rt, "topExpoEvent", createDirectEvent(rt, "onExpoEvent"));
    return events;
  }
};

class ExpoSurfaceNapiBinder final : public BaseComponentNapiBinder {
 public:
  napi_value createProps(
      napi_env env,
      facebook::react::ShadowView const shadowView) override {
    ArkJS arkJS(env);
    auto propsBuilder = arkJS.createObjectBuilder();
    if (auto viewProps =
            std::dynamic_pointer_cast<const facebook::react::ViewProps>(shadowView.props)) {
      propsBuilder.addProperty("transform", viewProps->transform.matrix);
    }
    if (auto expoProps =
            std::dynamic_pointer_cast<const expo::ExpoViewProps>(shadowView.props)) {
      auto it = expoProps->propsMap.find("expoProps");
      if (it != expoProps->propsMap.end()) {
        propsBuilder.addProperty("expoProps", arkJS.createFromDynamic(it->second));
      }
    }
    return propsBuilder.build();
  }

  void updateState(ComponentNapiBinder::StateUpdateContext const& ctx) override {
    auto state = std::dynamic_pointer_cast<
        const facebook::react::ConcreteState<expo::ExpoViewState>>(ctx.state);
    if (!state || ctx.newState == nullptr) {
      return;
    }
    napi_valuetype rootType = napi_undefined;
    if (napi_typeof(ctx.env, ctx.newState, &rootType) != napi_ok || rootType != napi_object) {
      return;
    }
    expo::ExpoViewState next = state->getData();
    bool changed = false;
    auto readOptionalFloat = [&](const char* key, float& out) {
      napi_value val = nullptr;
      if (napi_get_named_property(ctx.env, ctx.newState, key, &val) != napi_ok ||
          val == nullptr) {
        expo_harmony::clearPendingNapiException(ctx.env);
        return;
      }
      napi_valuetype type = napi_undefined;
      if (napi_typeof(ctx.env, val, &type) != napi_ok || type != napi_number) {
        return;
      }
      double num = 0.0;
      if (napi_get_value_double(ctx.env, val, &num) == napi_ok && std::isfinite(num)) {
        out = static_cast<float>(num);
        changed = true;
      }
    };
    readOptionalFloat("width", next._width);
    readOptionalFloat("height", next._height);
    readOptionalFloat("styleWidth", next._styleWidth);
    readOptionalFloat("styleHeight", next._styleHeight);
    if (changed) {
      state->updateState(std::move(next));
    }
  }
};

class ExpoSurfaceEventEmitRequestHandler final : public EventEmitRequestHandler {
 public:
  void handleEvent(EventEmitRequestHandler::Context const& ctx) override {
    if (ctx.eventName != "expoEvent") {
      return;
    }
    auto eventEmitter =
        ctx.shadowViewRegistry->getEventEmitter<expo::ExpoViewEventEmitter>(ctx.tag);
    if (!eventEmitter) {
      return;
    }
    auto payload = std::make_shared<expo_harmony::ExpoValue>(
        expo_harmony::napiToExpoValue(ctx.env, ctx.payload));
    eventEmitter->dispatch(
        "expoEvent",
        [payload](facebook::jsi::Runtime& rt) {
          return expo_harmony::expoValueToJSI(rt, *payload);
        });
  }
};
} // namespace rnoh
