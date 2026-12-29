import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import { pasteboard } from '@kit.BasicServicesKit';
import { http } from '@kit.NetworkKit';
import {
  Edges,
  FatalRNOHError,
  RNOHCoreContext,
  RNOHError,
  RNOHErrorDialog,
  RNOHErrorStack,
  RNInstanceError,
  StackFrame,
} from '@rnoh/react-native-openharmony';

export const EXPO_LOG_BOX_PACKAGE: string = '@expo/log-box';

const LOG_BOX_BUNDLE_URL: string = 'resource://rawfile/ExpoLogBox.bundle/index.html';
const LOG_BOX_BUNDLE_RAWFILE: string = 'ExpoLogBox.bundle/index.html';
const DOM_EVENT: string = '$$dom_event';
const NATIVE_ACTION: string = '$$native_action';
const NATIVE_ACTION_RESULT: string = '$$native_action_result';
const NATIVE_ACTION_NAMES: string[] = [
  'onReload',
  'fetchTextAsync',
  'onDismiss',
  'onMinimize',
  'onCopyText',
];
const MAX_ACTIVE_ERRORS: number = 50;
const FALLBACK_GUTTER: number = 16;

export interface ExpoLogBoxStackFrame {
  file: string;
  methodName: string;
  arguments: string[];
  lineNumber: number;
  column: number;
  collapse: boolean;
}

export interface ExpoLogBoxNativeLog {
  message: string;
  stack: ExpoLogBoxStackFrame[];
}

export interface ExpoLogBoxPropsPayload {
  platform: string;
  devServerUrl?: string;
  nativeLogs: ExpoLogBoxNativeLog[];
}

export interface ExpoLogBoxInitialProps {
  names: string[];
  props: ExpoLogBoxPropsPayload;
}

export interface ExpoLogBoxInjectedObject {
  EXPO_DOM_HOST_OS: string;
  initialProps: ExpoLogBoxInitialProps;
}

interface ExpoLogBoxFetchOptions {
  method?: string;
  body?: string;
  headers?: Record<string, Object>;
}

interface ExpoLogBoxActionData {
  actionId?: string;
  uid?: string;
  args?: Object[];
}

interface ExpoLogBoxActionMessage {
  type?: string;
  data?: ExpoLogBoxActionData;
}

interface ExpoLogBoxActionError {
  message: string;
}

interface ExpoLogBoxActionResultData {
  uid: string;
  actionId: string;
  result?: Object;
  error?: ExpoLogBoxActionError;
}

interface ExpoLogBoxActionResultPayload {
  type: string;
  data: ExpoLogBoxActionResultData;
}

interface ExpoLogBoxDomEventInit {
  detail: ExpoLogBoxActionResultPayload;
}

class ExpoLogBoxProxyBridge {
  public postMessage: (rawMessage: string) => void;
  public injectedObjectJson: () => string;

  constructor(send: (rawMessage: string) => void, readInjectedObject: () => string) {
    this.postMessage = send;
    this.injectedObjectJson = readInjectedObject;
  }
}

interface ParsedFileLocation {
  file: string;
  lineNumber: number;
  column: number;
}

function parseTrailingInt(value: string): number {
  if (value.length === 0) {
    return -1;
  }
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 48 || code > 57) {
      return -1;
    }
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : -1;
}

function parseFileLocation(rawLocation: string): ParsedFileLocation {
  const trimmed = rawLocation.trim();
  const lastColon = trimmed.lastIndexOf(':');
  if (lastColon <= 0) {
    return {
      file: trimmed.length > 0 ? trimmed : 'unknown',
      lineNumber: 0,
      column: 0,
    };
  }
  const lastPart = parseTrailingInt(trimmed.slice(lastColon + 1));
  if (lastPart < 0) {
    return {
      file: trimmed,
      lineNumber: 0,
      column: 0,
    };
  }
  const beforeLast = trimmed.slice(0, lastColon);
  const secondLastColon = beforeLast.lastIndexOf(':');
  if (secondLastColon > 0) {
    const prevPart = parseTrailingInt(beforeLast.slice(secondLastColon + 1));
    if (prevPart >= 0) {
      return {
        file: beforeLast.slice(0, secondLastColon),
        lineNumber: prevPart,
        column: lastPart,
      };
    }
  }
  return {
    file: beforeLast,
    lineNumber: lastPart,
    column: 0,
  };
}

function makeFrame(
  file: string,
  methodName: string,
  lineNumber: number,
  column: number,
  collapse: boolean
): ExpoLogBoxStackFrame {
  return {
    file: file.length > 0 ? file : 'unknown',
    methodName: methodName.length > 0 ? methodName : '<unknown>',
    arguments: [],
    lineNumber: lineNumber,
    column: column,
    collapse: collapse,
  };
}

function parseStackLine(rawLine: string): ExpoLogBoxStackFrame | null {
  let line = rawLine.trim();
  if (line.length === 0) {
    return null;
  }
  if (line.startsWith('at ')) {
    line = line.slice(3).trim();
  }
  const openParen = line.indexOf('(');
  const closeParen = line.lastIndexOf(')');
  if (openParen >= 0 && closeParen > openParen) {
    const methodName = line.slice(0, openParen).trim();
    const loc = parseFileLocation(line.slice(openParen + 1, closeParen));
    return makeFrame(loc.file, methodName, loc.lineNumber, loc.column, false);
  }
  const atIndex = line.indexOf('@');
  if (atIndex > 0) {
    const methodName = line.slice(0, atIndex).trim();
    const loc = parseFileLocation(line.slice(atIndex + 1));
    return makeFrame(loc.file, methodName, loc.lineNumber, loc.column, false);
  }
  const loc = parseFileLocation(line);
  if (loc.lineNumber > 0) {
    return makeFrame(loc.file, '<unknown>', loc.lineNumber, loc.column, false);
  }
  return makeFrame('unknown', line, 0, 0, false);
}

export function parseRnohErrorStack(
  rawStack: string | RNOHErrorStack | undefined
): ExpoLogBoxStackFrame[] {
  if (!rawStack) {
    return [];
  }
  if (rawStack instanceof RNOHErrorStack) {
    const frames: StackFrame[] = rawStack.getFrames();
    const mapped: ExpoLogBoxStackFrame[] = [];
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      mapped.push(
        makeFrame(
          frame.file ?? 'unknown',
          frame.methodName,
          frame.lineNumber ?? 0,
          frame.column ?? 0,
          frame.collapse === true
        )
      );
    }
    return mapped;
  }
  const lines = rawStack.split('\n');
  const parsed: ExpoLogBoxStackFrame[] = [];
  for (let i = 0; i < lines.length; i++) {
    const frame = parseStackLine(lines[i]);
    if (frame !== null) {
      parsed.push(frame);
    }
  }
  return parsed;
}

export function formatRnohErrorMessage(err: RNOHError): string {
  const rawMessage: Object | undefined = err.getMessage() as Object | undefined;
  const baseMessage = typeof rawMessage === 'string' ? (rawMessage as string).trim() : '';
  const sections: string[] = [
    baseMessage.length > 0 ? baseMessage : 'Unknown HarmonyOS error',
  ];
  const suggestions = err.getSuggestions();
  const validSuggestions: string[] = [];
  for (let i = 0; i < suggestions.length; i++) {
    const item = suggestions[i].trim();
    if (item.length > 0) {
      validSuggestions.push(item);
    }
  }
  if (validSuggestions.length > 0) {
    const lines: string[] = [];
    for (let i = 0; i < validSuggestions.length; i++) {
      lines.push(validSuggestions.length === 1 ? validSuggestions[i] : `${i + 1}) ${validSuggestions[i]}`);
    }
    sections.push('Suggestions:\n' + lines.join('\n'));
  }
  let details = '';
  if (err instanceof RNInstanceError) {
    const name = err.getRNInstanceName();
    const prefix = name && name.length > 0
      ? `(rnInstanceName="${name}", rnInstanceId=${err.getRNInstanceId()})`
      : `(rnInstanceId=${err.getRNInstanceId()})`;
    const body = err.getDetails().trim();
    details = body.length > 0 ? `${prefix}\n${body}` : prefix;
  } else {
    details = err.getDetails().trim();
  }
  if (details.length > 0 && !sections[0].includes(details)) {
    sections.push('Details:\n' + details);
  }
  return sections.join('\n\n');
}

export function buildExpoLogBoxInjectedJson(
  errors: RNOHError[],
  devServerOrigin: string
): string {
  const nativeLogs: ExpoLogBoxNativeLog[] = [];
  for (let i = 0; i < errors.length; i++) {
    const err = errors[i];
    nativeLogs.push({
      message: formatRnohErrorMessage(err),
      stack: parseRnohErrorStack(err.getStack()),
    });
  }
  const propsPayload: ExpoLogBoxPropsPayload = {
    platform: 'harmony',
    nativeLogs: nativeLogs,
  };
  if (devServerOrigin.length > 0) {
    propsPayload.devServerUrl = devServerOrigin;
  }
  const initialProps: ExpoLogBoxInitialProps = {
    names: NATIVE_ACTION_NAMES,
    props: propsPayload,
  };
  const injected: ExpoLogBoxInjectedObject = {
    EXPO_DOM_HOST_OS: 'harmony',
    initialProps: initialProps,
  };
  return JSON.stringify(injected);
}

const HARMONY_OVERLAY_STYLE_INJECT_JS: string =
  '(function(){' +
  'function apply(){' +
  'var root=document.head||document.documentElement;' +
  'if(!root){return;}' +
  'var id="expo-harmony-logbox-style";' +
  'if(document.getElementById(id)){return;}' +
  'var s=document.createElement("style");' +
  's.id=id;' +
  's.textContent="html,body,#root{height:100%;margin:0;padding:0;background:#111113;overflow:hidden;}[class$=\\"_overlay\\"],[class*=\\"_overlay \\"]{top:0 !important;}";' +
  'root.appendChild(s);' +
  '}' +
  'apply();' +
  'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",apply,{once:true});}' +
  '})();';

export function buildExpoLogBoxDocumentStartScript(devServerOrigin: string): string {
  const originLiteral = devServerOrigin.length > 0 ? JSON.stringify(devServerOrigin) : 'undefined';
  return [
    'globalThis.process = globalThis.process || {};',
    'globalThis.process.env = globalThis.process.env || {};',
    "globalThis.process.env.EXPO_DOM_HOST_OS = 'harmony';",
    `globalThis.process.env.EXPO_DEV_SERVER_ORIGIN = ${originLiteral};`,
    HARMONY_OVERLAY_STYLE_INJECT_JS,
  ].join('\n');
}

export function hasExpoLogBoxBundle(hostContext: common.Context | undefined): boolean {
  if (!hostContext) {
    return false;
  }
  try {
    const content = hostContext.resourceManager.getRawFileContentSync(LOG_BOX_BUNDLE_RAWFILE);
    return content.byteLength > 0;
  } catch (_error) {
    return false;
  }
}

export function mapHttpMethod(method: string): http.RequestMethod {
  const upper = method.trim().toUpperCase();
  if (upper === 'POST') {
    return http.RequestMethod.POST;
  }
  if (upper === 'PUT') {
    return http.RequestMethod.PUT;
  }
  if (upper === 'DELETE') {
    return http.RequestMethod.DELETE;
  }
  if (upper === 'HEAD') {
    return http.RequestMethod.HEAD;
  }
  if (upper === 'OPTIONS') {
    return http.RequestMethod.OPTIONS;
  }
  if (upper === 'TRACE') {
    return http.RequestMethod.TRACE;
  }
  if (upper === 'CONNECT') {
    return http.RequestMethod.CONNECT;
  }
  return http.RequestMethod.GET;
}

function buildHeaders(
  rawHeaders: Record<string, Object> | undefined,
  method: http.RequestMethod,
  body: string
): Record<string, string> {
  const headers: Record<string, string> = {};
  let hasContentType = false;
  if (rawHeaders !== undefined) {
    const entries = Object.entries(rawHeaders);
    for (let i = 0; i < entries.length; i++) {
      const key = entries[i][0];
      const value = entries[i][1];
      if (typeof value === 'string') {
        headers[key] = value;
        if (key.toLowerCase() === 'content-type') {
          hasContentType = true;
        }
      }
    }
  }
  if (
    !hasContentType &&
    body.length > 0 &&
    (method === http.RequestMethod.POST || method === http.RequestMethod.PUT)
  ) {
    headers['Content-Type'] = 'application/json; charset=utf-8';
  }
  return headers;
}

function buildActionResultScript(payload: ExpoLogBoxActionResultPayload): string {
  const eventInit: ExpoLogBoxDomEventInit = { detail: payload };
  const serialized = JSON.stringify(eventInit);
  return `(function(){try{window.dispatchEvent(new CustomEvent(${JSON.stringify(DOM_EVENT)},${serialized}));}catch(e){console.warn('ExpoLogBox dispatch failed',e);}})();true;`;
}

function extractErrorMessage(error: Object): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

@CustomDialog
struct ExpoLogBoxCustomDialog {
  public controller!: CustomDialogController;
  public ctx!: RNOHCoreContext;
  public devServerOrigin: string = '';
  public onClose: () => void = () => {};
  @State private useFallbackView: boolean = false;
  @State private activeErrors: RNOHError[] = [];
  @State private insets: Edges<number> = { top: 0, left: 0, right: 0, bottom: 0 };
  private web: webview.WebviewController = new webview.WebviewController();
  private isControllerAttached: boolean = false;
  private cleanUpListeners: (() => void)[] = [];
  private bridge: ExpoLogBoxProxyBridge = new ExpoLogBoxProxyBridge(
    (rawMessage: string): void => {
      this.handleWebMessage(rawMessage);
    },
    (): string => buildExpoLogBoxInjectedJson(this.activeErrors, this.devServerOrigin)
  );

  aboutToAppear(): void {
    const initialError = this.ctx.devToolsController.getLastError();
    if (initialError !== null) {
      this.appendError(initialError);
    }
    this.cleanUpListeners.push(
      this.ctx.devToolsController.eventEmitter.subscribe('NEW_ERROR', (err: RNOHError) => {
        this.appendError(err);
        if (!this.useFallbackView && this.isControllerAttached) {
          try {
            this.web.loadUrl(LOG_BOX_BUNDLE_URL);
          } catch (_error) {
            this.useFallbackView = true;
          }
        }
      })
    );
    this.insets = this.ctx.safeAreaInsetsProvider.safeAreaInsets;
    this.cleanUpListeners.push(
      this.ctx.safeAreaInsetsProvider.eventEmitter.subscribe(
        'SAFE_AREA_INSETS_CHANGE',
        (insets: Edges<number>) => {
          this.insets = insets;
        }
      )
    );
  }

  aboutToDisappear(): void {
    for (let i = 0; i < this.cleanUpListeners.length; i++) {
      this.cleanUpListeners[i]();
    }
    this.cleanUpListeners = [];
    if (this.isControllerAttached) {
      try {
        this.web.deleteJavaScriptRegister('ReactNativeWebView');
      } catch (_error) {
        // Ignore cleanup failures during teardown.
      }
      this.isControllerAttached = false;
    }
  }

  private appendError(err: RNOHError): void {
    const count = this.activeErrors.length;
    if (count > 0 && this.activeErrors[count - 1] === err) {
      return;
    }
    const next = this.activeErrors.slice();
    next.push(err);
    if (next.length > MAX_ACTIVE_ERRORS) {
      next.splice(0, next.length - MAX_ACTIVE_ERRORS);
    }
    this.activeErrors = next;
  }

  private latestError(): RNOHError | null {
    if (this.activeErrors.length === 0) {
      return null;
    }
    return this.activeErrors[this.activeErrors.length - 1];
  }

  private isLatestFatal(): boolean {
    const latest = this.latestError();
    return latest instanceof FatalRNOHError;
  }

  private closeOverlay(): void {
    try {
      this.controller.close();
    } catch (_error) {
      // Ignore if already closed.
    }
    this.onClose();
  }

  private sendActionResult(uid: string, actionId: string, result: Object): void {
    const data: ExpoLogBoxActionResultData = {
      uid: uid,
      actionId: actionId,
      result: result,
    };
    this.dispatchActionPayload({ type: NATIVE_ACTION_RESULT, data: data });
  }

  private sendActionError(uid: string, actionId: string, message: string): void {
    const errObj: ExpoLogBoxActionError = { message: message };
    const data: ExpoLogBoxActionResultData = {
      uid: uid,
      actionId: actionId,
      error: errObj,
    };
    this.dispatchActionPayload({ type: NATIVE_ACTION_RESULT, data: data });
  }

  private dispatchActionPayload(payload: ExpoLogBoxActionResultPayload): void {
    if (!this.isControllerAttached || this.useFallbackView) {
      return;
    }
    const script = buildActionResultScript(payload);
    this.web.runJavaScript(script).catch((_error: Error) => {
      // Ignore script delivery errors when the overlay is closing.
    });
  }

  private handleWebMessage(rawMessage: string): void {
    let message: ExpoLogBoxActionMessage;
    try {
      message = JSON.parse(rawMessage) as ExpoLogBoxActionMessage;
    } catch (_error) {
      return;
    }
    if (message.type !== NATIVE_ACTION || message.data === undefined) {
      return;
    }
    const data = message.data;
    const actionId = typeof data.actionId === 'string' ? data.actionId : '';
    const uid = typeof data.uid === 'string' ? data.uid : '';
    const args: Object[] = Array.isArray(data.args) ? data.args : [];
    if (actionId.length === 0 || uid.length === 0) {
      return;
    }
    if (actionId === 'onReload') {
      this.closeOverlay();
      this.ctx.devToolsController.reload('ExpoLogBox:Reload');
      return;
    }
    if (actionId === 'onDismiss' || actionId === 'onMinimize') {
      if (!this.isLatestFatal()) {
        this.closeOverlay();
      }
      this.sendActionResult(uid, actionId, true);
      return;
    }
    if (actionId === 'onCopyText') {
      const text = args.length > 0 && typeof args[0] === 'string' ? args[0] : '';
      this.copyTextAsync(text)
        .then(() => {
          this.sendActionResult(uid, actionId, true);
        })
        .catch((error: Object) => {
          this.sendActionError(uid, actionId, extractErrorMessage(error));
        });
      return;
    }
    if (actionId === 'fetchTextAsync') {
      this.performFetchTextAsync(uid, actionId, args);
      return;
    }
    this.sendActionError(uid, actionId, `Unsupported LogBox native action: ${actionId}`);
  }

  private async copyTextAsync(text: string): Promise<void> {
    const pasteData = pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, text);
    await pasteboard.getSystemPasteboard().setData(pasteData);
  }

  private performFetchTextAsync(uid: string, actionId: string, args: Object[]): void {
    const url = args.length > 0 && typeof args[0] === 'string' ? args[0].trim() : '';
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      this.sendActionError(uid, actionId, 'Unsupported URL protocol for fetchTextAsync');
      return;
    }
    const rawOptions: ExpoLogBoxFetchOptions | undefined =
      args.length > 1 && args[1] !== null && args[1] !== undefined
        ? (args[1] as ExpoLogBoxFetchOptions)
        : undefined;
    const method = mapHttpMethod(
      rawOptions !== undefined && typeof rawOptions.method === 'string' ? rawOptions.method : 'GET'
    );
    const body =
      rawOptions !== undefined && typeof rawOptions.body === 'string' ? rawOptions.body : '';
    const headers = buildHeaders(rawOptions?.headers, method, body);
    const requestOptions: http.HttpRequestOptions = {
      method: method,
      header: headers,
      expectDataType: http.HttpDataType.STRING,
      connectTimeout: 5000,
      readTimeout: 10000,
    };
    if (
      body.length > 0 &&
      method !== http.RequestMethod.GET &&
      method !== http.RequestMethod.HEAD
    ) {
      requestOptions.extraData = body;
    }
    this.executeHttpRequest(url, requestOptions, uid, actionId);
  }

  private async executeHttpRequest(
    url: string,
    requestOptions: http.HttpRequestOptions,
    uid: string,
    actionId: string
  ): Promise<void> {
    const client = http.createHttp();
    try {
      const response = await client.request(url, requestOptions);
      let text = '{}';
      if (typeof response.result === 'string') {
        text = response.result.length > 0 ? response.result : '{}';
      } else if (response.result !== null && response.result !== undefined) {
        text = JSON.stringify(response.result);
      }
      this.sendActionResult(uid, actionId, text);
    } catch (error) {
      this.sendActionError(uid, actionId, extractErrorMessage(error as Object));
    } finally {
      client.destroy();
    }
  }

  private getFallbackStack(): string {
    const latest = this.latestError();
    if (latest === null) {
      return '';
    }
    const stack = latest.getStack();
    if (!stack) {
      return '';
    }
    return stack.toString().split('\n').map((line: string) => line.trim()).join('\n\n').trim();
  }

  private getFallbackMessage(): string {
    const latest = this.latestError();
    return latest !== null ? formatRnohErrorMessage(latest) : '';
  }

  private buildCopySummary(): string {
    const parts: string[] = [];
    const message = this.getFallbackMessage();
    if (message.length > 0) {
      parts.push(message);
    }
    const stack = this.getFallbackStack();
    if (stack.length > 0) {
      parts.push('Stack:\n' + stack);
    }
    return parts.join('\n\n');
  }

  build() {
    if (!this.useFallbackView) {
      Column() {
        Web({ src: LOG_BOX_BUNDLE_URL, controller: this.web })
          .width('100%')
          .layoutWeight(1)
          .backgroundColor('#111113')
          .javaScriptAccess(true)
          .domStorageAccess(true)
          .fileAccess(true)
          .javaScriptOnDocumentStart([
            {
              script: buildExpoLogBoxDocumentStartScript(this.devServerOrigin),
              scriptRules: ['*'],
            },
          ])
          .javaScriptProxy({
            object: this.bridge,
            name: 'ReactNativeWebView',
            methodList: ['postMessage', 'injectedObjectJson'],
            controller: this.web,
          })
          .onControllerAttached(() => {
            this.isControllerAttached = true;
          })
          .onPageEnd(() => {
            if (this.isControllerAttached && !this.useFallbackView) {
              this.web.runJavaScript(HARMONY_OVERLAY_STYLE_INJECT_JS).catch((_error: Error) => {
                // Ignore style injection errors during teardown.
              });
            }
          })
          .onErrorReceive((event) => {
            if (event && event.request && event.request.isMainFrame()) {
              this.useFallbackView = true;
            }
          })
          .onRenderExited(() => {
            this.useFallbackView = true;
          })
      }
      .width('100%')
      .height('100%')
      .backgroundColor('#111113')
      .padding({ top: this.insets.top, bottom: this.insets.bottom })
    } else {
      Column() {
        Scroll() {
          Column() {
            Text(this.getFallbackMessage())
              .width('100%')
              .fontColor(Color.White)
              .backgroundColor('#C13130')
              .padding({
                top: FALLBACK_GUTTER,
                left: this.insets.left + FALLBACK_GUTTER,
                right: this.insets.right + FALLBACK_GUTTER,
                bottom: FALLBACK_GUTTER,
              })
              .fontWeight(FontWeight.Bold)
            if (this.getFallbackStack().length > 0) {
              Text('Stack')
                .width('100%')
                .fontColor('#888888')
                .fontSize(12)
                .fontWeight(FontWeight.Bold)
                .padding({
                  top: FALLBACK_GUTTER,
                  left: this.insets.left + FALLBACK_GUTTER,
                  right: this.insets.right + FALLBACK_GUTTER,
                })
              Text(this.getFallbackStack())
                .width('100%')
                .fontColor('#AAAAAA')
                .fontSize(12)
                .padding({
                  top: FALLBACK_GUTTER / 2,
                  left: this.insets.left + FALLBACK_GUTTER,
                  right: this.insets.right + FALLBACK_GUTTER,
                  bottom: FALLBACK_GUTTER,
                })
            }
          }
          .width('100%')
          .padding({ bottom: FALLBACK_GUTTER })
        }
        .width('100%')
        .layoutWeight(1)
        .align(Alignment.TopStart)
        .edgeEffect(EdgeEffect.Spring)

        Row() {
          Button('Copy')
            .backgroundColor('#1A1A1A')
            .onClick(() => {
              this.copyTextAsync(this.buildCopySummary()).catch((_error: Object) => {
                // Ignore clipboard failure in fallback UI.
              });
            })
          Button('Dismiss')
            .backgroundColor('#1A1A1A')
            .enabled(!this.isLatestFatal())
            .onClick(() => {
              if (!this.isLatestFatal()) {
                this.closeOverlay();
              }
            })
          Button('Reload')
            .backgroundColor('#1A1A1A')
            .onClick(() => {
              this.closeOverlay();
              this.ctx.devToolsController.reload('ExpoLogBox:Reload');
            })
        }
        .width('100%')
        .height(64)
        .justifyContent(FlexAlign.SpaceEvenly)
        .borderWidth({ top: 1 })
        .borderColor('#666666')
      }
      .width('100%')
      .height('100%')
      .backgroundColor('#1A1A1A')
      .padding({ top: this.insets.top, bottom: this.insets.bottom })
    }
  }
}

@Component
export struct ExpoLogBoxOverlay {
  public ctx: RNOHCoreContext | undefined = undefined;
  @Prop devServerOrigin: string = '';
  @State private useNativeDialogFallback: boolean = false;
  private controller: CustomDialogController | undefined = undefined;
  private isOpened: boolean = false;
  private cleanUpListeners: (() => void)[] = [];

  aboutToAppear(): void {
    if (!this.ctx) {
      this.ctx = AppStorage.get<RNOHCoreContext>('RNOHCoreContext');
    }
    if (!this.ctx) {
      this.useNativeDialogFallback = true;
      return;
    }
    if (!hasExpoLogBoxBundle(this.getUIContext().getHostContext())) {
      this.useNativeDialogFallback = true;
      return;
    }
    const coreCtx = this.ctx;
    this.controller = new CustomDialogController({
      cornerRadius: 0,
      customStyle: true,
      autoCancel: false,
      cancel: () => {
        this.isOpened = false;
      },
      alignment: DialogAlignment.TopStart,
      backgroundColor: Color.Transparent,
      builder: ExpoLogBoxCustomDialog({
        ctx: coreCtx,
        devServerOrigin: this.devServerOrigin,
        onClose: () => {
          this.isOpened = false;
        },
      }),
    });
    this.cleanUpListeners.push(
      coreCtx.devToolsController.eventEmitter.subscribe('NEW_ERROR', (_err: RNOHError) => {
        this.openDialog();
      })
    );
    this.cleanUpListeners.push(
      coreCtx.devToolsController.eventEmitter.subscribe('DISMISS_RNOH_ERROR_DIALOG', () => {
        this.closeDialog();
      })
    );
    if (coreCtx.devToolsController.getLastError() !== null) {
      this.openDialog();
    }
  }

  aboutToDisappear(): void {
    for (let i = 0; i < this.cleanUpListeners.length; i++) {
      this.cleanUpListeners[i]();
    }
    this.cleanUpListeners = [];
    this.closeDialog();
  }

  private openDialog(): void {
    if (this.isOpened || this.controller === undefined) {
      return;
    }
    this.isOpened = true;
    this.controller.open();
  }

  private closeDialog(): void {
    if (!this.isOpened || this.controller === undefined) {
      return;
    }
    try {
      this.controller.close();
    } catch (_error) {
      // Ignore if already closed.
    }
    this.isOpened = false;
  }

  build() {
    if (this.useNativeDialogFallback) {
      RNOHErrorDialog({ ctx: this.ctx })
    }
  }
}
