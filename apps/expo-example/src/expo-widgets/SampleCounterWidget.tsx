import { Button, HStack, Image, ProgressView, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, frame, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type SampleWidgetProps = {
  count: number;
  note: string;
  logoPath: string;
};

export const SAMPLE_WIDGET_NAME = 'example-counter';

const SampleCounterWidgetComponent = (props: SampleWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const small = environment.widgetFamily === 'systemSmall';
  const textColor = environment.colorScheme === 'dark' ? '#F2F2F7' : '#111827';

  return (
    <VStack modifiers={[padding({ all: 12 })]} alignment="leading" spacing={6}>
      <HStack spacing={8}>
        <Text modifiers={[font({ weight: 'bold', size: small ? 14 : 18 })]}>
          卡片 {small ? '小尺寸' : '中尺寸'}
        </Text>
        {props.logoPath.length > 0
          ? <Image uiImage={props.logoPath} modifiers={[frame({ width: 20, height: 20 })]} />
          : null}
      </HStack>
      <Text modifiers={[foregroundStyle(textColor)]}>
        计数 {props.count} · {props.note}
      </Text>
      <ProgressView value={(props.count % 5) / 5} />
      <Button
        target="inc"
        label="+1"
        onPress={() => ({ count: props.count + 1, note: '按钮回调已更新', logoPath: props.logoPath })}
      />
      <Button target="noop" label="无回调" />
      <Button label="自动编号" />
    </VStack>
  );
};

export function renderSampleCounterWidget(props: SampleWidgetProps, environment: WidgetEnvironment) {
  const small = environment.widgetFamily === 'systemSmall';
  const textColor = environment.colorScheme === 'dark' ? '#F2F2F7' : '#111827';

  return (
    <VStack modifiers={[padding({ all: 12 })]} alignment="leading" spacing={6}>
      <HStack spacing={8}>
        <Text modifiers={[font({ weight: 'bold', size: small ? 14 : 18 })]}>
          卡片 {small ? '小尺寸' : '中尺寸'}
        </Text>
        {props.logoPath.length > 0
          ? <Image uiImage={props.logoPath} modifiers={[frame({ width: 20, height: 20 })]} />
          : null}
      </HStack>
      <Text modifiers={[foregroundStyle(textColor)]}>
        计数 {props.count} · {props.note}
      </Text>
      <ProgressView value={(props.count % 5) / 5} />
      <Button
        target="inc"
        label="+1"
        onPress={() => ({ count: props.count + 1, note: '按钮回调已更新', logoPath: props.logoPath })}
      />
      <Button target="noop" label="无回调" />
      <Button label="自动编号" />
    </VStack>
  );
}

export const sampleCounterWidget = createWidget(SAMPLE_WIDGET_NAME, SampleCounterWidgetComponent);

export const sampleCounterWidgetSource = SampleCounterWidgetComponent as unknown as string;
