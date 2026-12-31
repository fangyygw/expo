"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.XcodeUtils = exports.XcodeProjectFile = exports.Version = exports.UsesNonExemptEncryption = exports.Updates = exports.Target = exports.Scheme = exports.RequiresFullScreen = exports.ProvisioningProfile = exports.PrivacyInfo = exports.Permissions = exports.Paths = exports.Orientation = exports.Name = exports.Maps = exports.Locales = exports.Google = exports.Entitlements = exports.DeviceFamily = exports.DevServer = exports.DevelopmentTeam = exports.DeploymentTarget = exports.BundleIdentifier = exports.BuildScheme = exports.BuildProperties = exports.Bitcode = void 0;
exports.Bitcode = __importStar(require("./Bitcode"));
exports.BuildProperties = __importStar(require("./BuildProperties"));
exports.BuildScheme = __importStar(require("./BuildScheme"));
exports.BundleIdentifier = __importStar(require("./BundleIdentifier"));
exports.DeploymentTarget = __importStar(require("./DeploymentTarget"));
exports.DevelopmentTeam = __importStar(require("./DevelopmentTeam"));
exports.DevServer = __importStar(require("./DevServer"));
exports.DeviceFamily = __importStar(require("./DeviceFamily"));
exports.Entitlements = __importStar(require("./Entitlements"));
exports.Google = __importStar(require("./Google"));
exports.Locales = __importStar(require("./Locales"));
exports.Maps = __importStar(require("./Maps"));
exports.Name = __importStar(require("./Name"));
exports.Orientation = __importStar(require("./Orientation"));
exports.Paths = __importStar(require("./Paths"));
exports.Permissions = __importStar(require("./Permissions"));
exports.PrivacyInfo = __importStar(require("./PrivacyInfo"));
exports.ProvisioningProfile = __importStar(require("./ProvisioningProfile"));
exports.RequiresFullScreen = __importStar(require("./RequiresFullScreen"));
exports.Scheme = __importStar(require("./Scheme"));
exports.Target = __importStar(require("./Target"));
exports.Updates = __importStar(require("./Updates"));
exports.UsesNonExemptEncryption = __importStar(require("./UsesNonExemptEncryption"));
exports.Version = __importStar(require("./Version"));
exports.XcodeProjectFile = __importStar(require("./XcodeProjectFile"));
exports.XcodeUtils = __importStar(require("./utils/Xcodeproj"));
//# sourceMappingURL=index.js.map