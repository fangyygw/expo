"""Verify Expo Router F-11-001 on the foreground demo, without changing system settings."""
import time
from device import bounds, foreground, page, press, run, screenshot


def back():
    if not foreground():
        raise RuntimeError('应用未在前台')
    run('shell', 'uitest', 'uiInput', 'keyEvent', 'Back')
    time.sleep(0.8)


def expect(label, shot=None):
    nodes = page([label], label, timeout=12)
    if shot:
        screenshot(shot)
    return nodes


def tap(label):
    press(expect(label), label)
    time.sleep(0.8)
    print(label, flush=True)


def open_case():
    case = 'F-11-001 顶部标签与分栏导航'
    initial = page(['真机验证 →|自动用例|' + case + '|打开双标签页'], '入口')
    if '打开双标签页' in initial:
        return
    if '自动用例' in initial:
        back()
    if case not in initial:
        nodes = expect('真机验证 →')
        if '路由导航' not in nodes:
            # The text input has no text until typed. Bound it by its two visible neighbours.
            _, _, _, bottom = bounds(nodes['真机验证 →'])
            left, top, right, _ = bounds(nodes['系统UI与交互'])
            if not foreground() or not 0 < top - bottom <= 420:
                raise RuntimeError('搜索框位置不确定')
            run('shell', 'uitest', 'uiInput', 'inputText', str((left + right) // 2),
                str((top + bottom) // 2 + 10), 'router')
            time.sleep(0.7)
        tap('路由导航')
    tap(case)
    expect('打开分栏页', 'nested-demo')


def check_tabs():
    tap('打开双标签页')
    expect('计数 0', 'nested-count')
    tap('加一')
    expect('计数 1')
    tap('路径')
    expect('/nav-tabs/path', 'nested-path')
    tap('计数')
    expect('计数 1', 'nested-return')
    back()
    expect('打开分栏页')
    print('PASS tabs', flush=True)


def check_compact_split():
    tap('打开分栏页')
    expect('第一个项目', 'nested-split')
    tap('第二个项目')
    expect('当前选择为 B，应与主栏最近一次点击相同。', 'nested-detail')
    back()
    expect('第一个项目', 'nested-back')
    back()
    expect('打开双标签页')
    print('PASS split', flush=True)


if __name__ == '__main__':
    open_case()
    check_tabs()
    check_compact_split()
