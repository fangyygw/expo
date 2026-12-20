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

const expected =
  '返回有效经纬度坐标（优先验证国内地标「北京市东城区天安门」坐标位于北京范围内；未匹配时回退验证海外伦敦地址）。';

function isValidCoord(loc: API.LocationGeocodedLocation) {
  return (
    Number.isFinite(loc.latitude) &&
    Math.abs(loc.latitude) <= 90 &&
    Number.isFinite(loc.longitude) &&
    Math.abs(loc.longitude) <= 180
  );
}

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    const runGeocode = async (address: string) => {
      try {
        return await API.geocodeAsync(address);
      } catch (err) {
        const code = errorCode(err);
        if (code && GEOCODE_UNAVAILABLE_CODES.has(code)) {
          throw new CaseConditionError(`当前设备系统地理编码服务不可用（${code}）。`);
        }
        throw err;
      }
    };

    // Prefer a domestic address first (CN region / HarmonyOS / Android devices without GMS), then fall back to London.
    const bjPlaces = await runGeocode('北京市东城区天安门');
    const bjMatched = bjPlaces.find(
      (loc) =>
        isValidCoord(loc) &&
        loc.latitude > 39.7 &&
        loc.latitude < 40.2 &&
        loc.longitude > 116.1 &&
        loc.longitude < 116.7
    );
    if (bjMatched) {
      return (
        '查询地址：北京市东城区天安门\n返回地点数量：' +
        bjPlaces.length +
        '；匹配坐标：(' +
        bjMatched.latitude.toFixed(4) +
        ', ' +
        bjMatched.longitude.toFixed(4) +
        ')'
      );
    }
    const londonPlaces = await runGeocode('221B Baker Street, London');
    const londonMatched = londonPlaces.find(
      (loc) =>
        isValidCoord(loc) &&
        loc.latitude > 51.3 &&
        loc.latitude < 51.8 &&
        loc.longitude > -0.6 &&
        loc.longitude < 0.4
    );
    assertResult(
      Boolean(londonMatched),
      `未匹配预期范围：北京返回 ${JSON.stringify(bjPlaces)}；伦敦返回 ${JSON.stringify(londonPlaces)}`
    );
    return (
      '查询地址：221B Baker Street, London\n返回地点数量：' +
      londonPlaces.length +
      '；匹配坐标：(' +
      londonMatched!.latitude.toFixed(4) +
      ', ' +
      londonMatched!.longitude.toFixed(4) +
      ')'
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。需要系统地理编码服务可用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「解析示例地址」，调用 geocodeAsync（优先查询「北京市东城区天安门」，未匹配时回退「221B Baker Street, London」）。'}
        </Text>
        <Text>{"2. 查看「执行结果」中的结果数量和坐标范围判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="解析示例地址">
        <ActionButton
          label="解析示例地址"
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
