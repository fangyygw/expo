import { DomWebView, type DomWebViewRef } from '@expo/dom-webview';
import type { RefObject } from 'react';

const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { margin: 0; font: 18px sans-serif; color: #122033; }
  section { box-sizing: border-box; padding: 16px; min-height: 660px; }
  #target { min-height: 240px; background: #d3f2e3; }
</style>
<section><h2 id="marker">内置 WebView 页面</h2><p>向下滚动查看第二个区域。</p></section>
<section id="target"><h2>滚动目标</h2><p>这里是内置页面的第二个区域。</p></section>
</html>`;
const source = { uri: 'data:text/html;charset=UTF-8,' + encodeURIComponent(html) };

export function FixtureWebView({
  view,
  onMessage,
}: {
  view: RefObject<DomWebViewRef | null>;
  onMessage: (message: string) => void;
}) {
  return (
    <DomWebView
      ref={view}
      source={source}
      containerStyle={{ height: 240, flex: 0 }}
      injectedJavaScript="window.ReactNativeWebView.postMessage('fixture-ready'); true;"
      onMessage={({ nativeEvent }) => onMessage(nativeEvent.data)}
    />
  );
}
