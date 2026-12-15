#include "RNOH/PackageProvider.h"
#include "ExpoPackage.h"

namespace rnoh {
std::vector<std::shared_ptr<Package>> PackageProvider::getPackages(Package::Context ctx) {
  return {std::make_shared<ExpoPackage>(ctx)};
}
} // namespace rnoh
