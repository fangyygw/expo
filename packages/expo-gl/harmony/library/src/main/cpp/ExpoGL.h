#pragma once
#include <ReactCommon/TurboModule.h>
#include <jsi/jsi.h>

namespace expo_gl {
facebook::jsi::Value invoke(facebook::jsi::Runtime &,
                            facebook::react::TurboModule &,
                            const facebook::jsi::Value *, size_t);
}
