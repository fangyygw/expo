/** Whether this running host was built with the development launcher. */
export declare function isAvailable(): boolean;
/** Open a Metro bundle on a developer-selected server. */
export declare function loadApp(url: string): Promise<void>;
export declare function getRecentApps(): Promise<string[]>;
