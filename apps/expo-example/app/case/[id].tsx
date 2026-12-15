/*!
 * @expo-rnoh-copyright
 *
 * Copyright 2026-present, Baoshuo <i@baoshuo.ren> ( https://baoshuo.ren ).
 * Released under MIT license. https://github.com/renbaoshuo/expo-harmony
 */

import { findPublicItem } from '../../src/validation/PublicCases';
import PublicDetail from '../../src/validation/PublicDetail';
import { findCaseComponent, SCANNED_CASE_KEYS } from '@/src/registry';
import { LabScreen, Note, palette, spacing } from '@/src/ui';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

function getParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function CaseScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    title?: string | string[];
    module?: string | string[];
  }>();

  const id = getParam(params.id);
  const title = getParam(params.title);
  const moduleId = getParam(params.module);
  const screenTitle = title ? `${id ?? ''} ${title}`.trim() : (id ?? '用例详情');

  const entry = findPublicItem(moduleId, id);
  const CaseComponent = id ? findCaseComponent(id, moduleId) : null;

  if (!id || (!entry && !CaseComponent)) {
    return (
      <>
        <Stack.Screen options={{ title: screenTitle }} />
        <LabScreen
          description="当前用例尚未实现或未找到对应组件文件。"
          kicker={id ?? '未知用例'}
          title={title ?? '未找到用例'}>
          <Note>
            {id
              ? `请在 src/${moduleId ?? '<module>'}/cases/${id}.tsx 创建并导出用例组件。\n当前已扫描到 ${SCANNED_CASE_KEYS.length} 个用例文件${SCANNED_CASE_KEYS.length > 0 ? `：${SCANNED_CASE_KEYS.join(', ')}` : ''}。`
              : '缺少用例编号参数 id。'}
          </Note>
        </LabScreen>
      </>
    );
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: screenTitle }} />
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {entry ? (
          <PublicDetail key={moduleId + id} item={entry} />
        ) : CaseComponent ? (
          <CaseComponent key={moduleId + id} id={id} title={title} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: palette.canvas,
    flex: 1,
  },
  page: {
    gap: spacing.section,
    paddingBottom: 48,
    paddingHorizontal: spacing.page,
    paddingTop: 16,
  },
});
