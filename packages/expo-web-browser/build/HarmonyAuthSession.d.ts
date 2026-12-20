import { type WebBrowserAuthSessionResult, type WebBrowserResult } from './WebBrowser.types';
export declare function dismissHarmonyAuthSession(): void;
export declare function openHarmonyAuthSession(returnUrl: string | null | undefined, open: () => Promise<WebBrowserResult>): Promise<WebBrowserAuthSessionResult>;
//# sourceMappingURL=HarmonyAuthSession.d.ts.map