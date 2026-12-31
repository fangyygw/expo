import { ArkHostBridge, ArkNode } from '../ArkTypes';
import { ArkNodeModifier, extractArkAnimation } from '../ArkModifiers';

function resolveProgressType(value?: string): ProgressType {
  if (value === 'ring') return ProgressType.Ring;
  if (value === 'eclipse') return ProgressType.Eclipse;
  if (value === 'scaleRing') return ProgressType.ScaleRing;
  if (value === 'capsule') return ProgressType.Capsule;
  return ProgressType.Linear;
}

function buildLinearStyle(node: ArkNode): LinearStyleOptions {
  const opts: LinearStyleOptions = {};
  if (node.props.strokeWidth !== undefined) opts.strokeWidth = node.props.strokeWidth;
  if (node.props.enableSmoothEffect !== undefined) {
    opts.enableSmoothEffect = node.props.enableSmoothEffect;
  }
  return opts;
}

function buildRingStyle(node: ArkNode): RingStyleOptions {
  const opts: RingStyleOptions = {};
  if (node.props.strokeWidth !== undefined) opts.strokeWidth = node.props.strokeWidth;
  if (node.props.enableSmoothEffect !== undefined) {
    opts.enableSmoothEffect = node.props.enableSmoothEffect;
  }
  return opts;
}

function buildScaleRingStyle(node: ArkNode): ScaleRingStyleOptions {
  const opts: ScaleRingStyleOptions = {};
  if (node.props.strokeWidth !== undefined) opts.strokeWidth = node.props.strokeWidth;
  if (node.props.scaleCount !== undefined) opts.scaleCount = node.props.scaleCount;
  if (node.props.scaleWidth !== undefined) opts.scaleWidth = node.props.scaleWidth;
  if (node.props.enableSmoothEffect !== undefined) {
    opts.enableSmoothEffect = node.props.enableSmoothEffect;
  }
  return opts;
}

function buildCapsuleStyle(node: ArkNode): CapsuleStyleOptions {
  const opts: CapsuleStyleOptions = {};
  if (node.props.enableSmoothEffect !== undefined) {
    opts.enableSmoothEffect = node.props.enableSmoothEffect;
  }
  return opts;
}

function buildEclipseStyle(node: ArkNode): EclipseStyleOptions {
  const opts: EclipseStyleOptions = {};
  if (node.props.enableSmoothEffect !== undefined) {
    opts.enableSmoothEffect = node.props.enableSmoothEffect;
  }
  return opts;
}

@Component
export struct ArkProgressNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    if (this.node.props.progressType === 'ring') {
      Progress({
        value: this.node.props.value !== undefined ? this.node.props.value : 0,
        total:
          this.node.props.total !== undefined && this.node.props.total > 0
            ? this.node.props.total
            : 100,
        type: ProgressType.Ring
      })
        .value(this.node.props.value !== undefined ? this.node.props.value : 0)
        .color(this.node.props.color !== undefined ? this.node.props.color : '#0a59f7')
        .backgroundColor(
          this.node.props.backgroundColor !== undefined
            ? this.node.props.backgroundColor
            : undefined
        )
        .style(buildRingStyle(this.node))
        .attributeModifier(
          new ArkNodeModifier<ProgressAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    } else if (this.node.props.progressType === 'scaleRing') {
      Progress({
        value: this.node.props.value !== undefined ? this.node.props.value : 0,
        total:
          this.node.props.total !== undefined && this.node.props.total > 0
            ? this.node.props.total
            : 100,
        type: ProgressType.ScaleRing
      })
        .value(this.node.props.value !== undefined ? this.node.props.value : 0)
        .color(this.node.props.color !== undefined ? this.node.props.color : '#0a59f7')
        .backgroundColor(
          this.node.props.backgroundColor !== undefined
            ? this.node.props.backgroundColor
            : undefined
        )
        .style(buildScaleRingStyle(this.node))
        .attributeModifier(
          new ArkNodeModifier<ProgressAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    } else if (this.node.props.progressType === 'capsule') {
      Progress({
        value: this.node.props.value !== undefined ? this.node.props.value : 0,
        total:
          this.node.props.total !== undefined && this.node.props.total > 0
            ? this.node.props.total
            : 100,
        type: ProgressType.Capsule
      })
        .value(this.node.props.value !== undefined ? this.node.props.value : 0)
        .color(this.node.props.color !== undefined ? this.node.props.color : '#0a59f7')
        .backgroundColor(
          this.node.props.backgroundColor !== undefined
            ? this.node.props.backgroundColor
            : undefined
        )
        .style(buildCapsuleStyle(this.node))
        .attributeModifier(
          new ArkNodeModifier<ProgressAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    } else if (this.node.props.progressType === 'eclipse') {
      Progress({
        value: this.node.props.value !== undefined ? this.node.props.value : 0,
        total:
          this.node.props.total !== undefined && this.node.props.total > 0
            ? this.node.props.total
            : 100,
        type: ProgressType.Eclipse
      })
        .value(this.node.props.value !== undefined ? this.node.props.value : 0)
        .color(this.node.props.color !== undefined ? this.node.props.color : '#0a59f7')
        .backgroundColor(
          this.node.props.backgroundColor !== undefined
            ? this.node.props.backgroundColor
            : undefined
        )
        .style(buildEclipseStyle(this.node))
        .attributeModifier(
          new ArkNodeModifier<ProgressAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    } else {
      Progress({
        value: this.node.props.value !== undefined ? this.node.props.value : 0,
        total:
          this.node.props.total !== undefined && this.node.props.total > 0
            ? this.node.props.total
            : 100,
        type: resolveProgressType(this.node.props.progressType)
      })
        .value(this.node.props.value !== undefined ? this.node.props.value : 0)
        .color(this.node.props.color !== undefined ? this.node.props.color : '#0a59f7')
        .backgroundColor(
          this.node.props.backgroundColor !== undefined
            ? this.node.props.backgroundColor
            : undefined
        )
        .style(buildLinearStyle(this.node))
        .attributeModifier(
          new ArkNodeModifier<ProgressAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    }
  }
}

@Component
export struct ArkLoadingProgressNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    LoadingProgress()
      .color(this.node.props.color !== undefined ? this.node.props.color : '#0a59f7')
      .enableLoading(this.node.props.enableLoading !== false)
      .attributeModifier(
        new ArkNodeModifier<LoadingProgressAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}
