import { SharedRef } from 'expo-modules-core';
import type { CameraPictureOptions, CameraViewRef, PhotoResult, SavePictureOptions } from './Camera.types';
declare const ImageReference: new (id: number) => InstanceType<typeof SharedRef<"image">> & {
    __expo_shared_object_id__?: number;
};
export declare class PictureRef extends ImageReference {
    nativeRefType: string;
    readonly width: number;
    readonly height: number;
    private closed;
    private pending;
    private constructor();
    /** @internal Only create a reference from a fresh native capture. */
    static capture(camera: CameraViewRef | null, options: CameraPictureOptions): Promise<PictureRef>;
    savePictureAsync(options?: SavePictureOptions): Promise<PhotoResult>;
    release(): void;
}
export default PictureRef;
//# sourceMappingURL=PictureRef.harmony.d.ts.map