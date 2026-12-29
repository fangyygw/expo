import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-03-001'];

export default function TestCase() {
  const [disableDeviceFallback, setDisableDeviceFallback] = useState(false);
  const [strongOnly, setStrongOnly] = useState(false);

  return (
    <LocalAuthCase
      spec={spec}
      manual
      extraContent={
        <View style={styles.row}>
          <Pressable
            style={[styles.chip, disableDeviceFallback && styles.chipActive]}
            onPress={() => setDisableDeviceFallback((v) => !v)}
          >
            <Text style={[styles.chipText, disableDeviceFallback && styles.chipTextActive]}>
              disableDeviceFallback: {String(disableDeviceFallback)}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.chip, strongOnly && styles.chipActive]}
            onPress={() => setStrongOnly((v) => !v)}
          >
            <Text style={[styles.chipText, strongOnly && styles.chipTextActive]}>
              biometricsSecurityLevel: {strongOnly ? 'strong' : 'weak'}
            </Text>
          </Pressable>
        </View>
      }
      execute={async () => {
        const options: LocalAuthentication.LocalAuthenticationOptions = {
          promptMessage: '请完成本地身份验证',
          cancelLabel: '取消',
          disableDeviceFallback,
          biometricsSecurityLevel: strongOnly ? 'strong' : 'weak',
        };
        const result = await LocalAuthentication.authenticateAsync(options);
        if (typeof result?.success !== 'boolean') {
          throw new Error(`authenticateAsync 返回结构异常：${JSON.stringify(result)}`);
        }
        if (!result.success && typeof result.error !== 'string') {
          throw new Error(`认证失败时缺少 error 字段：${JSON.stringify(result)}`);
        }
        return [
          `1. 请求参数：${JSON.stringify(options)}`,
          `2. 返回结果：${JSON.stringify(result)}`,
          result.success
            ? '3. 身份认证成功，请核对弹窗标题与体验后点击人工审核通过（注：HarmonyOS 取消按钮文案由系统控件固定）'
            : `3. 认证未通过（error=${result.error}）；若设备未录入生物识别/密码返回 not_enrolled 属预期行为`,
        ].join('\n');
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: '#2563EB',
  },
  chipText: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
});
