"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateModulesProviderAsync = generateModulesProviderAsync;
const platforms_1 = require("../platforms");
const harmony_1 = require("../platforms/harmony");
/** Generates ExpoModulesProvider file listing all packages to link
 */
async function generateModulesProviderAsync(modules, params) {
    if (params.platform === 'harmony') {
        return (0, harmony_1.generateHarmonyProviderAsync)(modules, params.targetPath);
    }
    const platformLinking = (0, platforms_1.getLinkingImplementationForPlatform)(params.platform);
    if (!('generateModulesProviderAsync' in platformLinking)) {
        throw new Error(`Generating modules provider is not available for platform "${params.platform}"`);
    }
    await platformLinking.generateModulesProviderAsync(modules, params.targetPath, params.entitlementPath, params);
}
//# sourceMappingURL=generatePackageList.js.map