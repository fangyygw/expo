import type { GLSnapshot, SnapshotOptions } from './GLView.types';
declare function createCameraTextureAsync(id: number, tag: number): Promise<{
    exglObjId: number;
}>;
declare function createSurface(surfaceId: string, worklets?: boolean): number;
declare const bindings: {
    createCameraTextureAsync: typeof createCameraTextureAsync;
    destroyObjectAsync(objectId: number, contextId?: number): Promise<boolean>;
    createSurface: typeof createSurface;
    createContextAsync(worklets?: boolean): Promise<{
        exglCtxId: number;
    }>;
    destroyContextAsync(id: number): Promise<boolean>;
    takeSnapshotAsync(id: number, options?: SnapshotOptions): Promise<GLSnapshot>;
};
export default bindings;
//# sourceMappingURL=GLBindings.harmony.d.ts.map