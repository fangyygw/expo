import { SharedObject, SharedRef } from 'expo';
import type { ActionCrop, ImageResult, SaveOptions } from './ImageManipulator.types';
type Handle = {
    id: number;
    width: number;
    height: number;
};
type Source = string | {
    nativeRefType: string;
    __expo_shared_object_id__?: number;
};
declare const Base: new (id: number) => InstanceType<typeof SharedRef> & {
    __expo_shared_object_id__?: number;
};
declare class ImageRef extends Base {
    nativeRefType: string;
    width: number;
    height: number;
    constructor(result: Handle);
    saveAsync(options?: SaveOptions): Promise<ImageResult>;
}
declare class Context extends SharedObject {
    private actions;
    private source;
    constructor(source: Source);
    private add;
    resize(size: {
        width?: number | null;
        height?: number | null;
    }): this;
    rotate(degrees: number): this;
    crop(rect: ActionCrop['crop']): this;
    flip(direction: 'horizontal' | 'vertical'): this;
    reset(): this;
    renderAsync(): Promise<ImageRef>;
    release(): void;
}
declare const _default: {
    Context: typeof Context;
    Image: typeof ImageRef;
    manipulate: (source: Source) => Context;
};
export default _default;
//# sourceMappingURL=NativeImageManipulatorModule.harmony.d.ts.map