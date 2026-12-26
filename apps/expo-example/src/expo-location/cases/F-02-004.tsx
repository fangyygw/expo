import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { errorCode, requireLocation } from '../locationChecks';

const GEOCODE_UNAVAILABLE_CODES = new Set([
  'ERR_NO_GEOCODER',
  'ERR_NO_GEOCODE',
  'ERR_GEOCODING_NETWORK',
  'ERR_GEOCODING_FAILED',
]);

const BEIJING_COORDS = { latitude: 39.9087, longitude: 116.3975 };
const LONDON_COORDS = { latitude: 51.5237, longitude: -0.1585 };

const expected =
  '返回至少一条带可读地址字段的结果（优先查询北京天安门示例坐标，未匹配可读地址时回退伦敦示例坐标）。';

function findReadable(results: API.LocationGeocodedAddress[]) {
  return results.find(
    (item) => item.city || item.region || item.street || item.formattedAddress
  );
}

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    const runReverse = async (coords: { latitude: number; longitude: number }) => {
      try {
        return await API.reverseGeocodeAsync(coords);
      } catch (err) {
        const code = errorCode(err);
        if (code && GEOCODE_UNAVAILABLE_CODES.has(code)) {
          throw new CaseConditionError(`当前设备系统逆地理编码服务不可用（${code}）。`);
        }
        throw err;
      }
    };

    // Prefer Beijing coordinates first (matching F-02-003), then fall back to London.
    const bjResults = await runReverse(BEIJING_COORDS);
    const bjMatch = findReadable(bjResults);
    if (bjMatch) {
      return (
        `查询坐标：北京 (${BEIJING_COORDS.latitude}, ${BEIJING_COORDS.longitude})\n` +
        JSON.stringify({
          city: bjMatch.city,
          region: bjMatch.region,
          street: bjMatch.street,
          isoCountryCode: bjMatch.isoCountryCode,
          formattedAddress: bjMatch.formattedAddress,
        })
      );
    }

    const londonResults = await runReverse(LONDON_COORDS);
    const londonMatch = findReadable(londonResults);
    assertResult(
      londonMatch,
      `未返回可读的地址字段：北京返回 ${JSON.stringify(bjResults)}；伦敦返回 ${JSON.stringify(londonResults)}`
    );
    return (
      `查询坐标：伦敦回退 (${LONDON_COORDS.latitude}, ${LONDON_COORDS.longitude})\n` +
      JSON.stringify({
        city: londonMatch.city,
        region: londonMatch.region,
        street: londonMatch.street,
        isoCountryCode: londonMatch.isoCountryCode,
        formattedAddress: londonMatch.formattedAddress,
      })
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权（iOS / Android / HarmonyOS 通用）。需要系统地理编码服务可用。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「解析示例坐标」，优先传入北京坐标 (39.9087, 116.3975)，若未返回可读地址则回退伦敦坐标 (51.5237, -0.1585)。'}
        </Text>
        <Text>{'2. 在「执行结果」核对首个可读的城市、行政区或街道。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="解析示例坐标">
        <ActionButton
          label="解析示例坐标"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
