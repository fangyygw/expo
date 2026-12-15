import { MountedCheckHost } from '../src/validation/mountedChecks';
import { ImageCheckHost } from '../src/validation/imageViewChecks';
import { VerificationVideo } from '../src/validation/videoChecks';
import type { Inventory } from '../src/validation/exports';
import { useKeepAwake } from 'expo-keep-awake';
import { probes, runChecks, type Row } from '../src/verification';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, StyleSheet, View } from 'react-native';
import { ActionButton, Note, palette } from '../src/ui';
import { MODULES, SCANNED_CASE_KEYS } from '../src/registry';

function RunningWindow() {
  useKeepAwake('expo-example.verification', { suppressDeactivateWarnings: true });
  return null;
}
export default function Verification() {
  const [inventory, setInventory] = useState<Inventory>();
  const [running, setRunning] = useState(false);
  const [current, setCurrent] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [complete, setComplete] = useState(false);
  async function run() {
    setRunning(true);
    setComplete(false);
    setRows([]);
    try {
      setInventory(undefined);
      setInventory(await runChecks(setCurrent, setRows));
      setComplete(true);
    } finally {
      setCurrent('');
      setRunning(false);
    }
  }
  const count = (status: Row['status']) => rows.filter((row) => row.status === status).length;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: '真机验证' }} />
      {running && <RunningWindow />}
      {running && (
        <>
          <ImageCheckHost />
          <VerificationVideo />
          <MountedCheckHost />
        </>
      )}
      <Text style={styles.heading}>自动用例</Text>
      <Note>
        已收录 {MODULES.length} 个入口，共 {SCANNED_CASE_KEYS.length} 个用例文件。本页只运行其中{' '}
        {probes.length} 项。不会申请新权限、发送信息或修改个人数据。临时测试数据在结束后清理。
      </Note>
      <ActionButton
        label={running ? '检查中 · ' + current : '运行自动用例'}
        testID="run-checks"
        onPress={() => void run()}
        disabled={running}
      />
      <Text testID="check-summary" style={styles.summary}>
        {complete ? '检查结束' : '检查进度'} {rows.length}/{probes.length} · PASS {count('PASS')} ·
        FAIL {count('FAIL')} · 条件不足 {count('BLOCKED')}
      </Text>
      {inventory && (
        <View style={styles.item}>
          <Text style={styles.summary}>
            公开入口加载 {inventory.entries - inventory.unloaded.length}/{inventory.entries} ·
            顶层导出 {inventory.found}/{inventory.declared}
          </Text>
          <Note>
            另有 {inventory.indirect} 个通过工厂、Hook
            或全局对象使用的声明。导出核对只检查名称，不调用接口或挂载组件。
          </Note>
          {inventory.unloaded.length > 0 && (
            <Text selectable>无法加载　{inventory.unloaded.join('、')}</Text>
          )}
          {inventory.missing.length > 0 && (
            <Text selectable>未找到　{inventory.missing.join('、')}</Text>
          )}
        </View>
      )}
      {rows.map((row, i) => (
        <View key={row.key} style={styles.item}>
          <Text
            testID={'result-' + i}
            style={{
              fontWeight: '600',
              color:
                row.status === 'PASS' ? '#0B725E' : row.status === 'FAIL' ? '#B73723' : '#7D610F',
            }}>
            {row.status} {row.key}
          </Text>
          <Text>
            {row.title} · {row.message}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { padding: 18, gap: 10, paddingBottom: 48 },
  heading: { fontSize: 27, fontWeight: '700', color: palette.text },
  summary: { fontSize: 15, fontWeight: '600', marginVertical: 7 },
  item: { padding: 14, gap: 5, backgroundColor: palette.surface, borderRadius: 10 },
});
