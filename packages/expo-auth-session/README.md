# @expo-rnoh/expo-auth-session

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-auth-session) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/auth-session/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-auth-session` 的 HarmonyOS 伴生实现（JS 差异层），与官方 `expo-auth-session` 配套使用。本包不包含独立 ArkTS 原生模块：核心 OAuth 2.0 / OpenID Connect 流程直接复用上游纯 JS 实现与 HarmonyOS 伴生基础库（`expo-web-browser`、`expo-linking`、`expo-crypto`、`expo-constants`、`expo-application`），并在 JS 差异层中适配了 HarmonyOS 平台下 Facebook 与 Google Provider 的 `clientId` 解析逻辑。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-auth-session@57.0.17`，当前伴生包版本 `57.0.17-oh.4`）。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-auth-session expo-crypto expo-web-browser
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as AuthSession from 'expo-auth-session';
// 或按需导入
import { makeRedirectUri, useAuthRequest, exchangeCodeAsync } from 'expo-auth-session';
// 预置 Provider 子入口
import * as Google from 'expo-auth-session/providers/google';
import * as Facebook from 'expo-auth-session/providers/facebook';
```

### HarmonyOS 回调 Scheme 与运行说明

本包不包含独立 Config Plugin，也无需单独声明额外系统权限（发起 OAuth 网络请求依赖应用基础网络权限 `ohos.permission.INTERNET`）。接入自定义 Scheme 回调时请注意：

1. **配置自定义 Scheme**：在 `app.json` / `app.config.js` 中配置 `expo.scheme`（例如 `"scheme": "myapp"`），执行 `expo prebuild -p harmony` 后，应用 `harmony/entry/src/main/module.json5` 的主 Ability `skills[].uris` 将注册对应 Scheme，使浏览器授权完成重定向时可通过 `EntryAbility.onNewWant` 唤回应用。
2. **授权会话拉起与回调匹配**：`AuthRequest.promptAsync()` 底层调用 `expo-web-browser` 的 `openAuthSessionAsync`。在 HarmonyOS 上由 `@expo-rnoh/expo-web-browser` 通过系统浏览器打开授权页，同时监听 `ExpoLinking` 原生事件 `onURLReceived` 与 React Native `Linking` 的 `url` 事件；对 `redirectUri` 执行边界精确匹配（支持保留固定查询参数与 `#` fragment）。应用切回前台后内置 500ms 宽限窗口等待异步到达的 `onNewWant` 回调，超时未收到匹配 URL 则返回 `{ type: 'dismiss' }`。
3. **手动取消会话行为**：HarmonyOS 不允许前台 Ability 强制关闭外部浏览器进程，调用 `AuthSession.dismiss()` 时仅结束当前应用内等待中的授权会话并返回 `{ type: 'dismiss' }`，同时释放监听器与全局会话锁。

## API 对照表

JS 差异层位于 `overlay/src/providers/Facebook.ts` 与 `overlay/src/providers/Google.ts`；其余公开 API 直接复用上游 `expo-auth-session`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `makeRedirectUri` | `(options?: AuthSessionRedirectUriOptions) => string` | 支持。HarmonyOS 属非 Web 平台：当 `Constants.executionEnvironment` 为 `Bare` 或 `Standalone` 且传入 `options.native` 时优先返回 `options.native`；否则经 `expo-linking` 的 `createURL` 结合 `app.json` 的 `scheme`、`path`、`isTripleSlashed`、`queryParams` 生成回调 URI（如 `myapp://callback`）。支持 `preferLocalhost` 将 IPv4 地址替换为 `localhost`。 |
| `loadAsync` | `(config: AuthRequestConfig, issuerOrDiscovery: IssuerOrDiscovery) => Promise<AuthRequest>` | 支持。创建 `AuthRequest` 实例，解析 `DiscoveryDocument` 并异步预生成授权 URL（含 PKCE `codeVerifier` / `codeChallenge`）。 |
| `dismiss` | `() => void` | 支持（平台语义差异）。调用 `WebBrowser.dismissAuthSession()` 终止当前等待中的 `AuthSession`（Promise 返回 `{ type: 'dismiss' }`）并清理监听与会话锁；不会强制关闭已拉起的外部系统浏览器窗口。 |
| `getDefaultReturnUrl` | `(urlPath?: string, options?: Omit<CreateURLOptions, 'queryParams'>) => string` | 支持。经 `expo-linking` 生成带有 `expo-auth-session` 默认路径段的回调 URL。 |
| `getRedirectUrl` | `(path?: string) => string` | 已废弃（建议改用 `makeRedirectUri()`）。依赖旧版 Expo 代理服务 `https://auth.expo.io` 与 `Constants.expoConfig.originalFullName`，在未配置 `originalFullName` 的 HarmonyOS 原生工程中会抛出异常。 |
| `fetchDiscoveryAsync` | `(issuer: Issuer) => Promise<DiscoveryDocument>` | 支持。通过 `fetch` 请求 `<issuer>/.well-known/openid-configuration` 并映射标准 OIDC 端点字段。 |
| `resolveDiscoveryAsync` | `(issuerOrDiscovery: IssuerOrDiscovery) => Promise<DiscoveryDocument>` | 支持。传入字符串 Issuer URL 时自动调用 `fetchDiscoveryAsync`，传入 `DiscoveryDocument` 对象时直接返回。 |
| `issuerWithWellKnownUrl` | `(issuer: Issuer) => string` | 支持。为 Issuer URL 拼接标准 `/.well-known/openid-configuration` 路径。 |
| `exchangeCodeAsync` | `(config: AccessTokenRequestConfig, discovery: Pick<DiscoveryDocument, 'tokenEndpoint'>) => Promise<TokenResponse>` | 支持。使用授权码（及可选 PKCE `code_verifier`）向 `tokenEndpoint` 发起表单 POST 请求换取 `TokenResponse`。 |
| `refreshAsync` | `(config: RefreshTokenRequestConfig, discovery: Pick<DiscoveryDocument, 'tokenEndpoint'>) => Promise<TokenResponse>` | 支持。使用 `refreshToken` 向 `tokenEndpoint` 刷新访问令牌并返回新的 `TokenResponse`。 |
| `revokeAsync` | `(config: RevokeTokenRequestConfig, discovery: Pick<DiscoveryDocument, 'revocationEndpoint'>) => Promise<boolean>` | 支持。向 `revocationEndpoint` 提交令牌吊销请求；成功返回 `true`，缺失端点或请求失败抛出异常。 |
| `fetchUserInfoAsync` | `(config: Pick<TokenResponse, 'accessToken'>, discovery: Pick<DiscoveryDocument, 'userInfoEndpoint'>) => Promise<Record<string, any>>` | 支持。携带 `Bearer` 令牌向 OIDC `userInfoEndpoint` 拉取用户信息 JSON。 |
| `getCurrentTimeInSeconds` | `() => number` | 支持。返回当前 Unix 时间戳（单位：秒）。 |
| `requestAsync` | `<T>(requestUrl: string, fetchRequest: FetchRequest) => Promise<T>` | 支持。底层 HTTP 请求工具，自动编码表单/JSON 请求体并解析响应。 |

### Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useAuthRequest` | `(config: AuthRequestConfig, discovery: DiscoveryDocument \| null) => [AuthRequest \| null, AuthSessionResult \| null, (options?: AuthRequestPromptOptions) => Promise<AuthSessionResult>]` | 支持。组合 `useLoadedAuthRequest` 与 `useAuthRequestResult`，加载带 PKCE 的授权请求并提供 `promptAsync` 触发方法与响应状态。 |
| `useAutoDiscovery` | `(issuerOrDiscovery: IssuerOrDiscovery) => DiscoveryDocument \| null` | 支持。组件挂载或参数变化时自动拉取并缓存 `DiscoveryDocument`，加载完成前返回 `null`。 |
| `useLoadedAuthRequest` | `(config: AuthRequestConfig, discovery: DiscoveryDocument \| null, AuthRequestInstance: typeof AuthRequest) => AuthRequest \| null` | 支持。根据配置与 `discovery` 异步实例化并预加载指定 `AuthRequest` 子类，加载完成前返回 `null`。 |
| `useAuthRequestResult` | `(request: AuthRequest \| null, discovery: DiscoveryDocument \| null, customOptions?: AuthRequestPromptOptions) => [AuthSessionResult \| null, PromptMethod]` | 支持。绑定 `request.promptAsync`，维护最近一次 `AuthSessionResult`。 |

### Providers 子入口（含 HarmonyOS 差异层）

#### `expo-auth-session/providers/google`

| API | 签名 / 值 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useAuthRequest` | `(config?: Partial<GoogleAuthRequestConfig>, redirectUriOptions?: Partial<AuthSessionRedirectUriOptions>) => [GoogleAuthRequest \| null, AuthSessionResult \| null, (options?: AuthRequestPromptOptions) => Promise<AuthSessionResult>]` | **HarmonyOS 差异层适配**（`overlay/src/providers/Google.ts`）：<br>1. `clientId` 解析：在 `Platform.OS === 'harmony'` 时不再回退为上游默认的 `webClientId`，改为按优先级 **`config.clientId ?? config.androidClientId ?? config.webClientId`** 解析，缺失时错误提示指向 `'clientId'`。<br>2. 默认 `responseType`：HarmonyOS 视为已安装原生应用（`Platform.OS !== 'web'`），未指定时默认采用 `ResponseType.Code`。<br>3. 自动换取 Token：当 `shouldAutoExchangeCode` 未显式设为 `false` 且授权成功返回 `code` 时，自动通过 `AccessTokenRequest` 携带 PKCE `code_verifier` 向 Google `tokenEndpoint` 换取 `access_token` 与 `id_token`。<br>4. 默认 `redirectUri`：未显式提供时默认调用 `makeRedirectUri({ native: `${Application.applicationId}:/oauthredirect`, ...redirectUriOptions })`（`Application.applicationId` 在 HarmonyOS 上为应用 `bundleName`）。 |
| `useIdTokenAuthRequest` | `(config: Partial<GoogleAuthRequestConfig>, redirectUriOptions?: Partial<AuthSessionRedirectUriOptions>) => [GoogleAuthRequest \| null, AuthSessionResult \| null, (options?: AuthRequestPromptOptions) => Promise<AuthSessionResult>]` | 支持。在 HarmonyOS 上同样经上述 `useAuthRequest` 适配逻辑，因 `Platform.OS !== 'web'` 默认走授权码 + PKCE 自动换取流程以获取 `id_token`。 |
| `discovery` | `DiscoveryDocument` | 预置 Google OAuth 2.0 端点：`authorizationEndpoint`（`https://accounts.google.com/o/oauth2/v2/auth`）、`tokenEndpoint`（`https://oauth2.googleapis.com/token`）、`revocationEndpoint`（`https://oauth2.googleapis.com/revoke`）、`userInfoEndpoint`（`https://openidconnect.googleapis.com/v1/userinfo`）。 |

#### `expo-auth-session/providers/facebook`

| API | 签名 / 值 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useAuthRequest` | `(config?: Partial<FacebookAuthRequestConfig>, redirectUriOptions?: Partial<AuthSessionRedirectUriOptions>) => [FacebookAuthRequest \| null, AuthSessionResult \| null, (options?: AuthRequestPromptOptions) => Promise<AuthSessionResult>]` | **HarmonyOS 差异层适配**（`overlay/src/providers/Facebook.ts`）：<br>1. `clientId` 解析：在 `Platform.OS === 'harmony'` 时按优先级 **`config.clientId ?? config.androidClientId ?? config.webClientId`** 解析，缺失时错误提示指向 `'clientId'`。<br>2. 默认 `responseType`：沿用上游默认 `ResponseType.Token`（隐式流），自动附加 `public_profile` / `email` 基础 scope 与随机 `auth_nonce`。<br>3. 默认 `redirectUri`：未显式提供时默认调用 `makeRedirectUri({ native: `fb${clientId}://authorize`, ...redirectUriOptions })`。 |
| `discovery` | `DiscoveryDocument` | 预置 Facebook OAuth 端点：`authorizationEndpoint`（`https://www.facebook.com/v6.0/dialog/oauth`）、`tokenEndpoint`（`https://graph.facebook.com/v6.0/oauth/access_token`）。 |

### Classes

#### `AuthRequest`

管理符合 RFC 6749 与 RFC 7636（PKCE）的 OAuth 授权请求。支持属性：`clientId`、`clientSecret`、`redirectUri`、`responseType`、`scopes`、`state`、`url`、`usePKCE`（默认 `true`）、`codeVerifier`、`codeChallenge`、`codeChallengeMethod`（默认 `S256`，禁止 `Plain`）、`prompt`、`extraParams`。

| 成员 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getAuthRequestConfigAsync` | `() => Promise<AuthRequestConfig>` | 支持。开启 `usePKCE` 时通过 `expo-crypto`（`getRandomValues` + `SHA-256`）生成 `codeVerifier` 与 `codeChallenge` 并返回完整配置。 |
| `makeAuthUrlAsync` | `(discovery: AuthDiscoveryDocument) => Promise<string>` | 支持。加载配置并拼装完整授权 URL，缓存至实例 `url` 属性。 |
| `promptAsync` | `(discovery: AuthDiscoveryDocument, options?: AuthRequestPromptOptions) => Promise<AuthSessionResult>` | 支持。通过全局会话锁防止并发拉起（并发调用返回 `{ type: 'locked' }`），经 `expo-web-browser` 拉起系统浏览器并在捕获匹配回调后调用 `parseReturnUrl` 返回结果。 |
| `parseReturnUrl` | `(url: string) => AuthSessionResult` | 支持。解析回调 URL 的 query / fragment 参数，校验 `state`（不匹配返回 `type: 'error'` 且 `error.code === 'state_mismatch'`），存在 `access_token` 时自动构造 `TokenResponse`。 |

#### `TokenResponse`

封装 OAuth 2.0 令牌响应（RFC 6749 Section 5.1）。支持属性：`accessToken`、`tokenType`、`expiresIn`、`refreshToken`、`scope`、`state`、`idToken`、`issuedAt`、`rawResponse`。

| 成员 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `TokenResponse.fromQueryParams` | `(params: Record<string, any>) => TokenResponse` | 支持。从授权回调查询参数构造 `TokenResponse` 实例。 |
| `TokenResponse.isTokenFresh` | `(token: Pick<TokenResponse, 'expiresIn' \| 'issuedAt'>, secondsMargin?: number) => boolean` | 支持。根据 `issuedAt`、`expiresIn` 与提前余量判断令牌是否仍在有效期内。 |
| `getRequestConfig` | `() => TokenResponseConfig` | 支持。导出序列化令牌配置对象。 |
| `refreshAsync` | `(config: Omit<TokenRequestConfig, 'grantType' \| 'refreshToken'>, discovery: Pick<DiscoveryDocument, 'tokenEndpoint'>) => Promise<TokenResponse>` | 支持。基于当前 `refreshToken` 刷新令牌并原地更新当前实例字段。 |
| `shouldRefresh` | `() => boolean` | 支持。当存在 `refreshToken` 且令牌即将过期或已过期时返回 `true`。 |

#### 请求与错误类

| 类名 | 核心成员 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `Request<T, B>` | `performAsync(discovery)`、`getRequestConfig()`、`getQueryBody()` | 支持。所有令牌请求的抽象基类。 |
| `TokenRequest<T>` | `clientId`、`clientSecret`、`grantType`、`scopes`、`extraParams`、`extraHeaders`；`getHeaders()`、`getQueryBody()`、`getRequestConfig()`、`performAsync(discovery)` | 支持。通用令牌请求基类，构造 Basic 认证头或表单体并发送请求。 |
| `AccessTokenRequest` | 继承 `TokenRequest`，新增 `code`、`redirectUri` | 支持。`GrantType.AuthorizationCode` 授权码换 Token 请求。 |
| `RefreshTokenRequest` | 继承 `TokenRequest`，新增 `refreshToken` | 支持。`GrantType.RefreshToken` 刷新 Token 请求。 |
| `RevokeTokenRequest` | 继承 `Request`，属性 `clientId`、`clientSecret`、`token`、`tokenTypeHint`、`extraHeaders`；`getHeaders()`、`getQueryBody()`、`getRequestConfig()`、`performAsync(discovery)` | 支持。RFC 7009 令牌吊销请求。 |
| `ResponseError` | 继承 `CodedError`，属性 `code`、`description`、`uri`、`params`、`info` | 支持。OAuth 服务端响应错误基类。 |
| `AuthError` | 继承 `ResponseError`，新增 `state` | 支持。授权阶段错误（含 OAuth 2.0 / OIDC 错误码标准描述补充与 `state_mismatch`）。 |
| `TokenError` | 继承 `ResponseError` | 支持。令牌端点阶段错误。 |

### Enums & Types

| 名称 | 值 / 定义 | 说明 |
| --- | --- | --- |
| `CodeChallengeMethod` | `S256 = 'S256'`, `Plain = 'plain'` | PKCE 挑战算法；`AuthRequest` 仅允许 `S256`，传入 `Plain` 将直接抛出断言错误。 |
| `ResponseType` | `Code = 'code'`, `Token = 'token'`, `IdToken = 'id_token'` | OAuth 授权响应类型。 |
| `Prompt` | `None = 'none'`, `Login = 'login'`, `Consent = 'consent'`, `SelectAccount = 'select_account'` | OIDC 交互提示参数。 |
| `GrantType` | `AuthorizationCode = 'authorization_code'`, `Implicit = 'implicit'`, `RefreshToken = 'refresh_token'`, `ClientCredentials = 'client_credentials'` | OAuth 2.0 授权类型。 |
| `TokenTypeHint` | `AccessToken = 'access_token'`, `RefreshToken = 'refresh_token'` | 吊销令牌类型提示。 |
| `AuthRequestConfig` | `{ clientId: string; redirectUri: string; responseType?: ResponseType \| string; scopes?: string[]; clientSecret?: string; codeChallengeMethod?: CodeChallengeMethod; codeChallenge?: string; prompt?: Prompt \| Prompt[]; state?: string; extraParams?: Record<string, string>; usePKCE?: boolean }` | 授权请求配置对象。 |
| `AuthRequestPromptOptions` | `Omit<AuthSessionOpenOptions, 'windowFeatures'> & { url?: string; windowFeatures?: WebBrowserWindowFeatures }` | `promptAsync` 可选项（`windowFeatures` 仅 Web 生效）。 |
| `AuthSessionResult` | `{ type: 'cancel' \| 'dismiss' \| 'opened' \| 'locked' } \| { type: 'error' \| 'success'; errorCode: string \| null; error?: AuthError \| null; params: Record<string, string>; authentication: TokenResponse \| null; url: string }` | 授权会话结果联合类型。 |
| `AuthSessionRedirectUriOptions` | `{ path?: string; scheme?: string; queryParams?: Record<string, string \| undefined>; isTripleSlashed?: boolean; preferLocalhost?: boolean; native?: string }` | `makeRedirectUri` 参数类型。 |
| `DiscoveryDocument` / `AuthDiscoveryDocument` / `ProviderMetadata` / `ProviderMetadataEndpoints` / `Issuer` / `IssuerOrDiscovery` | OIDC / OAuth 2.0 端点与元数据发现文档类型集合 | 与上游完全一致。 |
| `TokenType` / `TokenRequestConfig` / `AccessTokenRequestConfig` / `RefreshTokenRequestConfig` / `RevokeTokenRequestConfig` / `TokenResponseConfig` / `ServerTokenResponseConfig` | 令牌请求与响应配置类型集合 | 与上游完全一致。 |
| `ProviderAuthRequestConfig` / `GoogleAuthRequestConfig` / `FacebookAuthRequestConfig` | Provider 扩展授权请求配置（含 `clientId`、`iosClientId`、`androidClientId`、`webClientId`、`language`、`loginHint`、`selectAccount`、`shouldAutoExchangeCode` 等） | HarmonyOS 推荐传入通用 `clientId`（亦兼容回退读取 `androidClientId` / `webClientId`）。 |
| `PromptMethod` / `FetchRequest` / `Headers` / `ResponseErrorConfig` / `AuthErrorConfig` | Hook 返回方法、HTTP 请求与错误配置辅助类型 | 与上游完全一致。 |

### Error codes

| 错误类 | 错误码 | 说明 |
| --- | --- | --- |
| `AuthError` | `state_mismatch` | `parseReturnUrl` 检测到回调 `state` 与 `AuthRequest.state` 不一致（CSRF 校验失败）。 |
| `AuthError` | `invalid_request`、`unauthorized_client`、`access_denied`、`unsupported_response_type`、`invalid_scope`、`server_error`、`temporarily_unavailable` | RFC 6749 OAuth 2.0 标准授权错误码。 |
| `AuthError` | `interaction_required`、`login_required`、`account_selection_required`、`consent_required`、`invalid_request_uri`、`invalid_request_object`、`request_not_supported`、`request_uri_not_supported`、`registration_not_supported` | OpenID Connect Core 1.0 标准授权错误码。 |
| `TokenError` | `invalid_request`、`invalid_client`、`invalid_grant`、`unauthorized_client`、`unsupported_grant_type` | RFC 6749 令牌端点标准错误码。 |

### Permissions

本包无专属 HarmonyOS 权限要求；发起 OAuth 网络请求依赖宿主应用的基础网络权限 `ohos.permission.INTERNET`。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
