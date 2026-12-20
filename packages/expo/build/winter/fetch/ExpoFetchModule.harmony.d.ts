import { SharedObject } from 'expo-modules-core';
import type { NativeHeadersType, NativeRequestInit, NativeResponseEvents } from './NativeRequest';
interface FetchStartResult {
    status: number;
    statusText: string;
    url: string;
    redirected: boolean;
    rawHeaders: NativeHeadersType;
}
interface FetchCompleteEvent {
    id: number;
    status: number;
    statusText: string;
    url: string;
    redirected: boolean;
    rawHeaders: NativeHeadersType;
}
declare class HarmonyNativeResponse extends SharedObject<NativeResponseEvents> {
    private _requestId;
    private _headers;
    private _status;
    private _statusText;
    private _url;
    private _redirected;
    private _bodyUsed;
    private _streaming;
    private _completed;
    private _canceled;
    private _finalized;
    private _errorMessage;
    private _pendingChunks;
    private _bufferPromise;
    private _resolveBuffer;
    private _rejectBuffer;
    get bodyUsed(): boolean;
    get _rawHeaders(): NativeHeadersType;
    get status(): number;
    get statusText(): string;
    get url(): string;
    get redirected(): boolean;
    _bindRequest(id: number, url: string): void;
    _setMetadata(result: FetchStartResult): void;
    _handleChunk(chunk: Uint8Array<ArrayBuffer>): void;
    _handleComplete(event: FetchCompleteEvent): void;
    _handleError(message: string): void;
    _abortPending(reason: string): void;
    _markFinished(): void;
    startStreaming(): Promise<Uint8Array<ArrayBuffer> | null>;
    cancelStreaming(reason: string): void;
    private _readArrayBuffer;
    arrayBuffer(): Promise<ArrayBuffer>;
    text(): Promise<string>;
    private _scheduleFinalization;
}
declare class HarmonyNativeRequest extends SharedObject {
    private readonly _response;
    private _requestId;
    private _canceled;
    constructor(response: HarmonyNativeResponse);
    start(url: string, requestInit: NativeRequestInit, requestBody: Uint8Array | null): Promise<HarmonyNativeResponse>;
    cancel(): void;
}
export declare const ExpoFetchModule: {
    NativeRequest: typeof HarmonyNativeRequest;
    NativeResponse: typeof HarmonyNativeResponse;
};
export {};
//# sourceMappingURL=ExpoFetchModule.harmony.d.ts.map