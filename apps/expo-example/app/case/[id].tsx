import { useEffect, useState } from 'react';
import { findPublicItem } from '../../src/validation/PublicCases';
import PublicDetail from '../../src/validation/PublicDetail';
import { DriverContext, type CaseDriver } from '../../src/validation/caseDriver';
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
    displayId?: string | string[];
    title?: string | string[];
    module?: string | string[];
  }>();

  const id = getParam(params.id);
  const displayCode = getParam(params.displayId) ?? id;
  const title = getParam(params.title);
  const moduleId = getParam(params.module);
  const screenTitle = title ? `${displayCode ?? ''} ${title}`.trim() : (displayCode ?? '用例详情');
  const [activeDriver, setActiveDriver] = useState<CaseDriver | null>(null);

  useEffect(() => {
    if (!__DEV__) return;
    const host = globalThis as Record<string, unknown>;
    host.__expoExampleCurrentCase = { id, displayCode, title, moduleId };
    host.__expoExampleRunCaseAction = (actionLabel?: string) => {
      let settled = false;
      host.__expoExampleLastCaseResult = null;
      return new Promise<Record<string, unknown>>((resolve) => {
        const finish = (status: string, output: string | undefined, manual: boolean, unmet?: boolean) => {
          if (settled) return;
          settled = true;
          const record = {
            id,
            displayCode,
            moduleId,
            action: actionLabel ?? null,
            status,
            output: output ?? '',
            manual,
            conditionUnmet: !!unmet,
          };
          host.__expoExampleLastCaseResult = record;
          resolve(record);
        };
        const driver: CaseDriver = {
          action: actionLabel,
          started: false,
          onOutcome(phase, output, manual, unmet) {
            const status = unmet
              ? 'CONDITION_UNMET'
              : phase === 'error'
                ? 'FAIL'
                : manual
                  ? 'MANUAL'
                  : 'PASS';
            finish(status, output, manual, unmet);
          },
          fail(error) {
            finish('FAIL', error instanceof Error ? error.message : String(error), false);
          },
          finish(output, manual) {
            finish(manual ? 'MANUAL' : 'PASS', output, manual);
          },
        };
        setActiveDriver(driver);
      });
    };
    return () => {
      setActiveDriver(null);
    };
  }, [id, displayCode, title, moduleId]);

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
          <DriverContext.Provider value={activeDriver}>
            <CaseComponent key={moduleId + id} id={id} title={title} />
          </DriverContext.Provider>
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
