#!/usr/bin/env node
'use strict';

// 生成「带 IP」的 exp:// 二维码,供 Expo Go (Harmony) 宿主扫码(GO-D2)。
//
// 为什么需要它:expo-rnoh start 在 apps/go 等宿主自检工程上会进 dev-client
// 模式且无深链 scheme,终端二维码回退为 dev server URL;host 解析落在
// localhost 时(Linux bench 实证,2026-09-16)设备扫码即连到设备自身。
//
// 重要实证(2026-09-16):Metro manifest 的 launchAsset.url 会「回显请求的
// Host 头」——用 127.0.0.1 要就回 127.0.0.1,用 LAN IP 要就回 LAN IP。因此
// 从本机探测 manifest 永远只能拿到回环地址,不能当 IP 来源;manifest 仅用于
// 确认该端口确实有 Metro 在跑。LAN IP 靠网卡探测或显式传入。
//
// 取 host 的优先级:
//   1. 命令行第 2 参 / REACT_NATIVE_PACKAGER_HOSTNAME 环境变量(与 Expo CLI 同名同义)
//   2. 本机网卡探测(跳过 lo/docker/veth 等虚拟口,优先 enp/eth/wlan)
//
// 用法:
//   corepack yarn qr:harmony                   # 默认端口 8081(Linux 基准)
//   node scripts/dev-qr.js 8082                # 指定 Metro 端口(对任意 Metro 均可,含 apps/go 自检)
//   node scripts/dev-qr.js 8082 10.50.40.87    # 多物理网卡时强制指定 host
//
// QR 打印复用 @expo/cli 自带的 printQRCode,零新增依赖。

const http = require('http');
const os = require('os');

const VIRTUAL_IF = /^(lo|docker|veth|virbr|vboxnet|zt|br-|utun|tun|vmnet)/;
const PREFERRED_IF = /^(enp|eth|ens|wlan|wlp|en0|en1|en2)/;

const port = Number(process.argv[2] || process.env.PORT || 8081);
const forcedHost = process.argv[3] || process.env.REACT_NATIVE_PACKAGER_HOSTNAME || process.env.QR_HOST;

/** 本机局域网 IP:两趟扫描,先物理网卡名,再任何非虚拟非回环保留地址。 */
function detectLanIp() {
  const ifaces = os.networkInterfaces();
  const names = Object.keys(ifaces);
  for (const pass of [names.filter((n) => PREFERRED_IF.test(n)), names]) {
    for (const name of pass) {
      if (VIRTUAL_IF.test(name)) {
        continue;
      }
      for (const addr of ifaces[name] || []) {
        if (addr.family === 'IPv4' && !addr.internal) {
          return addr.address;
        }
      }
    }
  }
  return null;
}

/** 探测该端口是否有 Metro 在跑(仅存活性检查;host 因回显机制不可用,见文件头)。 */
function probeMetro(port) {
  return new Promise((resolve) => {
    const req = http.get(
      {
        host: '127.0.0.1',
        port,
        path: '/?platform=harmony&dev=true',
        headers: { accept: 'application/expo+json' },
        timeout: 3000,
      },
      (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode === 200));
      }
    );
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

async function main() {
  const metroAlive = await probeMetro(port);
  if (!metroAlive) {
    console.warn(`⚠ 端口 ${port} 上未探测到 Metro(3s 内无 manifest 响应)。`);
    console.warn('  二维码仍会生成,但请先确认 dev server 已启动、端口无误。\n');
  }

  const host = forcedHost || detectLanIp();
  if (!host) {
    console.error('无法确定局域网 IP:请显式传入 host(node scripts/dev-qr.js <port> <ip>)。');
    process.exit(1);
  }

  const expUrl = `exp://${host}:${port}`;
  console.log(`\n  Expo Go (Harmony) 扫码地址  [host 来源: ${forcedHost ? '命令行/环境变量' : '本机网卡探测'}]`);
  console.log(`  ${expUrl}\n`);
  // 上一行 URL 也可直接手输或用于深链 aa start -U。

  try {
    const { printQRCode } = require('@expo/cli/build/src/utils/qr');
    printQRCode(expUrl).print();
  } catch (e) {
    // @expo/cli 内部路径变动时降级:URL 本身已够手输/自造码用。
    console.error(`(终端二维码打印不可用: ${e.message};复制上面的 URL 自造二维码即可)`);
  }
  console.log('\n  设备需与本机同网段;宿主扫码后即走 dev 链(GO-B1/D2)。');
}

main();
