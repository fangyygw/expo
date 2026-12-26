export declare function isEnabled(): boolean;
export declare function show(message: string): void;
export declare function addMessageListener(listener: (message: string) => void): { remove(): void };
