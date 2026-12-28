#pragma once

#include <jsi/jsi.h>
#include <functional>
#include <mutex>
#include <utility>
#include <vector>

namespace expo_harmony {

using CppModuleInstaller = std::function<void(facebook::jsi::Runtime&)>;

class ExpoCppRegistry final {
 public:
  static ExpoCppRegistry& instance() {
    static ExpoCppRegistry registry;
    return registry;
  }

  void registerRuntimeInstaller(CppModuleInstaller installer) {
    if (!installer) {
      return;
    }
    std::lock_guard<std::mutex> lock(m_mutex);
    m_installers.push_back(std::move(installer));
  }

  void installAll(facebook::jsi::Runtime& rt) const {
    std::vector<CppModuleInstaller> snapshot;
    {
      std::lock_guard<std::mutex> lock(m_mutex);
      snapshot = m_installers;
    }
    for (const auto& installer : snapshot) {
      installer(rt);
    }
  }

 private:
  ExpoCppRegistry() = default;

  mutable std::mutex m_mutex;
  std::vector<CppModuleInstaller> m_installers;
};

class AutoRegisterCppRuntimeInstaller final {
 public:
  explicit AutoRegisterCppRuntimeInstaller(CppModuleInstaller installer) {
    ExpoCppRegistry::instance().registerRuntimeInstaller(std::move(installer));
  }
};

} // namespace expo_harmony
