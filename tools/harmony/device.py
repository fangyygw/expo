"""Check the foreground example using visible UI nodes, never an app behind a lock screen."""
import json
import re
import subprocess
import sys
import time
from pathlib import Path

BUNDLE = 'com.hoperun.expo.example'
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.expo/harmony-tools'
OUT.mkdir(exist_ok=True, parents=True)


def run(*args):
    return subprocess.check_output(['hdc', *args], encoding='utf-8', timeout=30)


def foreground():
    pid = run('shell', 'pidof', BUNDLE).strip()
    if not pid.isdigit():
        return False
    windows = run('shell', 'hidumper', '-s', 'WindowManagerService', '-a', '-a')
    focus = re.search(r'^Focus window:\s*(\d+)', windows, re.M)
    return bool(focus and any(
        len(fields) >= 4 and fields[0].startswith('expoexample') and
        fields[2] == pid and fields[3] == focus[1]
        for fields in map(str.split, windows.splitlines())
    ))


def walk(node):
    a = node['attributes']
    if a.get('text'):
        yield a['text'].strip(), a['bounds']
    for child in node['children']:
        yield from walk(child)


def bounds(value):
    return tuple(map(int, re.findall(r'-?\d+', value)))


def layout():
    if not foreground():
        return []
    remote = '/data/local/tmp/expo-example-tests.json'
    if 'saved' not in run('shell', 'uitest', 'dumpLayout', '-p', remote):
        raise RuntimeError('UI hierarchy is unavailable')
    tree = json.loads(run('shell', 'cat', remote))
    if not foreground():
        return []
    visible = []
    for text, rect in walk(tree):
        x, y, u, v = bounds(rect)
        if x >= 0 and y >= 0 and u > x and v > y:
            visible.append((text, rect))
    return visible


def screenshot(name):
    if not foreground():
        raise RuntimeError('Example lost focus before capture')
    remote = '/data/local/tmp/expo-example-' + name + '.jpeg'
    result = run('shell', 'snapshot_display', '-f', remote)
    if 'jpeg' not in result.lower():
        raise RuntimeError('Screen capture failed')
    time.sleep(0.5)
    if not foreground():
        raise RuntimeError('Example lost focus during capture')
    run('file', 'recv', remote, str(OUT / (name + '.jpeg')))


def page(required, title, absent=(), timeout=22):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        nodes = dict(layout())
        if not any(label in nodes for label in absent) and all(
            any(re.fullmatch(label, text) for text in nodes) for label in required
        ):
            return nodes
        time.sleep(0.6)
    if not foreground():
        raise RuntimeError('示例未在前台或设备锁屏，无法验收界面')
    raise RuntimeError(title + '未显示，可能白屏或导航失败')


def press(nodes, label):
    if not foreground():
        raise RuntimeError('Example lost focus before tap')
    x, y, u, v = bounds(nodes[label])
    run('shell', 'uitest', 'uiInput', 'click', str((x+u)//2), str((y+v)//2))


def home(start=False):
    nodes = page(['模块实验室', r'共收录 \d+ 个测试入口', '真机验证 →'], '首页')
    count = next(int(m[1]) for text in nodes if (m := re.fullmatch(r'共收录 (\d+) 个测试入口', text)))
    screenshot('home')
    if start:
        press(nodes, '真机验证 →')
        nodes = page(['自动用例', '运行自动用例'], '验证页')
        screenshot('verification')
        press(nodes, '运行自动用例')
    return count


def summary():
    nodes = page([r'检查结束 .*'], '结果页', timeout=85)
    screenshot('summary')
    return next(text for text in nodes if text.startswith('检查结束 '))


def destination(label):
    """Get the ArkUI destination that actually owns this page's content."""
    windows = run('shell', 'hidumper', '-s', 'WindowManagerService', '-a', '-a')
    focus = re.search(r'^Focus window:\s*(\d+)', windows, re.M)
    if not focus or not foreground():
        raise RuntimeError('示例不在前台')
    tree = run('shell', 'hidumper', '-s', 'WindowManagerService', '-a',
               '-w ' + focus[1] + ' -inspector')
    if 'IsVisible: true' not in tree or '|-> Navigation childSize:' not in tree:
        raise RuntimeError('没有可见的 ArkUI Navigation')
    for section in reversed(tree.split('|-> NavDestination childSize:')[1:]):
        if '|-> NavDestinationContent childSize:' not in section:
            continue
        content = section.split('|-> NavDestinationContent childSize:', 1)[1]
        if re.search(r'text: ' + re.escape(label) + r'\s*$', content, re.M):
            return int(re.search(r'ID: (\d+)', section)[1])
    raise RuntimeError('原生页面中未找到 ' + label)


def back_navigation():
    # This test starts and ends at the home page. A background stack can
    # retain its nodes, so require the previous page's controls to disappear.
    page(['模块实验室', '真机验证 →'], '首页')
    pid = run('shell', 'pidof', BUNDLE).strip()
    windows = run('shell', 'hidumper', '-s', 'WindowManagerService', '-a', '-a')
    match = re.search(r'^expoexample\d+\s+\d+\s+' + re.escape(pid) +
                      r'\s+[^\n]*?\[\s*0\s+0\s+(\d+)\s+(\d+)\s*\]', windows, re.M)
    if not match or not foreground():
        raise RuntimeError('请在全屏前台打开示例首页')
    width, height = map(int, match.groups())

    def expect(required, title, absent=()):
        time.sleep(0.9)
        nodes = page(required, title, absent)
        if run('shell', 'pidof', BUNDLE).strip() != pid:
            raise RuntimeError('应用进程发生重启')
        return nodes

    def back(edge):
        if not foreground():
            raise RuntimeError('应用已离开前台')
        if edge == 'key':
            run('shell', 'uitest', 'uiInput', 'keyEvent', 'Back')
        else:
            start = 1 if edge == 'left' else width - 2
            y = str(height // 2)
            run('shell', 'uitest', 'uiInput', 'swipe', str(start), y, str(width // 2), y, '1200')

    case = 'F-04-001 根窗口背景色'
    home_labels = ['模块实验室', '系统界面', '真机验证 →']
    home_nodes = expect(home_labels, '首页', [case, '运行用例', '运行自动用例'])
    root = destination('模块实验室')
    press(home_nodes, '系统界面')
    module_nodes = expect([case], '模块页')
    module = destination(case)
    press(module_nodes, case)
    expect(['运行用例', '根窗口背景色'], '用例页')
    detail = destination('运行用例')
    if len({root, module, detail}) != 3:
        raise RuntimeError('三个页面没有对应独立的原生 NavDestination')
    print('NavDestination', root, module, detail, flush=True)
    screenshot('navigation-case')
    back('left')
    expect([case], '左滑返回模块页', ['运行用例'])
    if destination(case) != module:
        raise RuntimeError('未返回原模块实例')
    screenshot('navigation-module')
    back('right')
    home_nodes = expect(home_labels, '右滑返回首页', [case, '运行用例'])
    if destination('模块实验室') != root:
        raise RuntimeError('未返回原首页实例')
    screenshot('navigation-home')
    press(home_nodes, '真机验证 →')
    expect(['自动用例', '运行自动用例'], '验证页')
    if destination('运行自动用例') == root:
        raise RuntimeError('验证页未入栈')
    back('key')
    expect(home_labels, '系统返回键返回首页', ['运行自动用例'])
    if destination('模块实验室') != root:
        raise RuntimeError('系统返回键未回到原首页实例')
    print('PASS left edge, right edge, system back key')


if __name__ == '__main__':
    if '--back' in sys.argv:
        back_navigation()
    elif '--summary' in sys.argv:
        print(summary())
    else:
        print(home('--start' in sys.argv))
