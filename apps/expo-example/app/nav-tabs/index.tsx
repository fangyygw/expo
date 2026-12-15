import { useState } from 'react';
import { usePathname } from 'expo-router';
import { ActionButton, Panel, Note } from '../../src/ui';
export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Panel eyebrow={usePathname()} title={'计数 ' + count}>
      <Note>切换标签再返回，计数应保留。</Note>
      <ActionButton label="加一" onPress={() => setCount((c) => c + 1)} />
    </Panel>
  );
}
