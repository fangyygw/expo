import { DomWebView, type DomWebViewProps, type DomWebViewRef } from '@expo/dom-webview';
import type { RefObject } from 'react';

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>内置 WebView 页面</title>
<style>
  body { margin: 0; font: 18px sans-serif; color: #122033; }
  section { box-sizing: border-box; padding: 16px; min-height: 660px; }
  #target { min-height: 240px; background: #d3f2e3; }
</style>
</head>
<body>
<section><h2 id="marker">内置 WebView 页面</h2><p>向下滚动查看第二个区域。</p></section>
<section id="target"><h2>滚动目标</h2><p>这里是内置页面的第二个区域。</p></section>
</body>
</html>`;
const source = { uri: 'data:text/html;charset=UTF-8,' + encodeURIComponent(html) };

export type FixtureMessageEvent = Parameters<NonNullable<DomWebViewProps['onMessage']>>[0]['nativeEvent'];

export function FixtureWebView({
  view,
  onMessage,
  onEvent,
}: {
  view: RefObject<DomWebViewRef | null>;
  onMessage: (message: string) => void;
  onEvent?: (event: FixtureMessageEvent) => void;
}) {
  return (
    <DomWebView
      ref={view}
      source={source}
      containerStyle={{ height: 240, flex: 0 }}
      injectedJavaScript="window.ReactNativeWebView.postMessage('fixture-ready'); true;"
      onMessage={({ nativeEvent }) => {
        onEvent?.(nativeEvent);
        onMessage(nativeEvent.data);
      }}
    />
  );
}
