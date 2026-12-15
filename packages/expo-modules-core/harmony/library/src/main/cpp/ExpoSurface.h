#pragma once
#include "RNOH/BaseComponentJSIBinder.h"
#include "RNOH/BaseComponentNapiBinder.h"
#include <react/renderer/components/view/ConcreteViewShadowNode.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace rnoh {
inline constexpr char expoSurfaceName[] = "ExpoSurface";
using ExpoSurfaceNode = facebook::react::ConcreteViewShadowNode<expoSurfaceName>;
using ExpoSurfaceDescriptor = facebook::react::ConcreteComponentDescriptor<ExpoSurfaceNode>;
class ExpoSurfaceBinder final : public BaseComponentJSIBinder {
 protected:
  facebook::jsi::Object createNativeProps(facebook::jsi::Runtime& rt) override {
    auto props = BaseComponentJSIBinder::createNativeProps(rt);
    props.setProperty(rt, "expoName", true);
    props.setProperty(rt, "expoProps", true);
    props.setProperty(rt, "expoViewId", true);
    return props;
  }
};
}
