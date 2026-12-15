export { updateXcodeProject, type InlineModulesXcodeParams } from './xcodeProjectUpdates';
/** Register named ArkTS ExpoModule subclasses from the app's watched directories.
 * Run after autolinking has emitted a fresh ExpoModulesProvider. */
export declare function updateHarmonyProject({ projectRoot, etsRoot, watchedDirectories, }: {
    projectRoot: string;
    etsRoot: string;
    watchedDirectories: string[];
}): void;
