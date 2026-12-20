import type { ImageSource, ImageContentFit, ImageContentPositionObject } from '../Image.types';
type Size = {
    width: number;
    height: number;
};
export declare function selectSource(input: ImageSource[], layout: Size, density: number): ImageSource | undefined;
export declare function imageFrame(box: Size, image: Size, fit?: ImageContentFit, position?: ImageContentPositionObject): {
    position: "absolute";
    width: number;
    height: number;
    left: number;
    top: number;
} | undefined;
export {};
//# sourceMappingURL=harmonyLayout.d.ts.map