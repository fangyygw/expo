"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withFinalizedMod = void 0;
const withMod_1 = require("./withMod");
/**
 * Mods that don't modify any data, all unresolved functionality is performed inside a finalized mod.
 * All finalized mods run after all the other mods.
 *
 * @param config
 * @param platform
 * @param action
 */
const withFinalizedMod = (config, [platform, action]) => {
    return (0, withMod_1.withMod)(config, {
        platform,
        mod: 'finalized',
        action,
    });
};
exports.withFinalizedMod = withFinalizedMod;
//# sourceMappingURL=withFinalizedMod.js.map