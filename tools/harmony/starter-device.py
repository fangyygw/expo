"""Check the default template installed with the example's local signing identity."""
import re
import sys
import time
from device import BUNDLE, foreground, page, press, run, screenshot


def verify(name):
    title = re.escape(name)
    home = [title, 'HarmonyOS · 首页', '点我加一', '打开详情页']
    nodes = page([*home, '已点击 0 次'], '模板首页', timeout=32)
    pid = run('shell', 'pidof', BUNDLE).strip()
    screenshot('starter-home')
    press(nodes, '点我加一')
    nodes = page([*home, '已点击 1 次'], '计数', ['已点击 0 次'])
    press(nodes, '打开详情页')
    page([title, '详情页'], '模板详情', ['点我加一'])
    screenshot('starter-details')
    windows = run('shell', 'hidumper', '-s', 'WindowManagerService', '-a', '-a')
    match = re.search(r'^expoexample\d+\s+\d+\s+' + re.escape(pid) +
                      r'\s+[^\n]*?\[\s*0\s+0\s+(\d+)\s+(\d+)\s*\]', windows, re.M)
    if not match or not foreground():
        raise RuntimeError('模板窗口不在全屏前台')
    width, height = map(int, match.groups())
    mid = str(height // 2)
    run('shell', 'uitest', 'uiInput', 'swipe', '1', mid, str(width // 2), mid, '1200')
    time.sleep(0.8)
    page([*home, '已点击 1 次'], '模板返回', ['详情页'])
    if run('shell', 'pidof', BUNDLE).strip() != pid:
        raise RuntimeError('进程发生重启')
    screenshot('starter-return')
    print('PASS default template, counter, details, edge back, retained state and PID')


if __name__ == '__main__':
    verify(sys.argv[1])
