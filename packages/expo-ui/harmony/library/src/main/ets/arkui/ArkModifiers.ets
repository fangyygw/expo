import {
  ArkModifierEntry,
  parseAlignment,
  parseCurve,
  parseItemAlign
} from './ArkTypes';

export function hasModifier(modifiers: ArkModifierEntry[], type: string): boolean {
  for (let i = 0; i < modifiers.length; i++) {
    if (modifiers[i].type === type) {
      return true;
    }
  }
  return false;
}

export function extractModifierId(modifiers: ArkModifierEntry[], fallbackId: string): string {
  for (let i = modifiers.length - 1; i >= 0; i--) {
    const mod = modifiers[i];
    if (mod.type === 'id' && mod.strVal !== undefined && mod.strVal.length > 0) {
      return mod.strVal;
    }
  }
  return fallbackId;
}

export function extractArkAnimation(modifiers: ArkModifierEntry[]): AnimateParam | undefined {
  for (let i = modifiers.length - 1; i >= 0; i--) {
    const mod = modifiers[i];
    if (mod.type === 'animation') {
      const param: AnimateParam = {
        duration: mod.duration !== undefined ? mod.duration : 250,
        curve: parseCurve(mod.curve),
        delay: mod.delay !== undefined ? mod.delay : 0,
        iterations: mod.iterations !== undefined ? mod.iterations : 1
      };
      if (mod.playMode === 'reverse') {
        param.playMode = PlayMode.Reverse;
      } else if (mod.playMode === 'alternate') {
        param.playMode = PlayMode.Alternate;
      } else if (mod.playMode === 'alternateReverse') {
        param.playMode = PlayMode.AlternateReverse;
      } else {
        param.playMode = PlayMode.Normal;
      }
      return param;
    }
  }
  return undefined;
}

export function extractArkVisibility(modifiers: ArkModifierEntry[]): Visibility | undefined {
  for (let i = modifiers.length - 1; i >= 0; i--) {
    const mod = modifiers[i];
    if (mod.type === 'visibility') {
      if (mod.strVal === 'hidden') return Visibility.Hidden;
      if (mod.strVal === 'none') return Visibility.None;
      return Visibility.Visible;
    }
  }
  return undefined;
}

export function extractArkZIndex(modifiers: ArkModifierEntry[]): number | undefined {
  for (let i = modifiers.length - 1; i >= 0; i--) {
    const mod = modifiers[i];
    if (mod.type === 'zIndex' && mod.numVal !== undefined) {
      return mod.numVal;
    }
  }
  return undefined;
}

export function modifiersSignature(modifiers: ArkModifierEntry[]): string {
  if (modifiers.length === 0) {
    return '';
  }
  try {
    return JSON.stringify(modifiers);
  } catch (_error) {
    return String(modifiers.length);
  }
}

export function applyArkCommonModifiers<T extends CommonMethod<T>>(
  instance: T,
  modifiers: ArkModifierEntry[],
  nodeId: string,
  emit: (nodeId: string, event: string, value: Object) => void,
  allowClick: boolean,
  allowAppear: boolean = true,
  isRtl: boolean = false
): void {
  instance.direction(isRtl ? Direction.Rtl : Direction.Ltr);
  for (let i = 0; i < modifiers.length; i++) {
    const mod = modifiers[i];
    const kind = mod.type;
    if (kind === 'width') {
      if (mod.widthStr !== undefined) {
        instance.width(mod.widthStr);
      } else if (mod.widthNum !== undefined) {
        instance.width(mod.widthNum);
      }
    } else if (kind === 'height') {
      if (mod.heightStr !== undefined) {
        instance.height(mod.heightStr);
      } else if (mod.heightNum !== undefined) {
        instance.height(mod.heightNum);
      }
    } else if (kind === 'size') {
      const sizeOpts: SizeOptions = {};
      if (mod.widthStr !== undefined) sizeOpts.width = mod.widthStr;
      else if (mod.widthNum !== undefined) sizeOpts.width = mod.widthNum;
      if (mod.heightStr !== undefined) sizeOpts.height = mod.heightStr;
      else if (mod.heightNum !== undefined) sizeOpts.height = mod.heightNum;
      instance.size(sizeOpts);
    } else if (kind === 'padding') {
      const pad: Padding = {
        top: mod.top !== undefined ? mod.top : 0,
        right: mod.right !== undefined ? mod.right : 0,
        bottom: mod.bottom !== undefined ? mod.bottom : 0,
        left: mod.left !== undefined ? mod.left : 0
      };
      instance.padding(pad);
    } else if (kind === 'margin') {
      const mar: Margin = {
        top: mod.top !== undefined ? mod.top : 0,
        right: mod.right !== undefined ? mod.right : 0,
        bottom: mod.bottom !== undefined ? mod.bottom : 0,
        left: mod.left !== undefined ? mod.left : 0
      };
      instance.margin(mar);
    } else if (kind === 'layoutWeight' && mod.numVal !== undefined) {
      instance.layoutWeight(mod.numVal);
    } else if (kind === 'align' && mod.strVal !== undefined) {
      instance.align(parseAlignment(mod.strVal));
    } else if (kind === 'alignSelf' && mod.strVal !== undefined) {
      instance.alignSelf(parseItemAlign(mod.strVal));
    } else if (kind === 'offset') {
      const pos: Position = {
        x: mod.x !== undefined ? mod.x : 0,
        y: mod.y !== undefined ? mod.y : 0
      };
      instance.offset(pos);
    } else if (kind === 'zIndex' && mod.numVal !== undefined) {
      instance.zIndex(mod.numVal);
    } else if (kind === 'backgroundColor' && mod.color !== undefined) {
      instance.backgroundColor(mod.color);
    } else if (kind === 'foregroundColor' && mod.color !== undefined) {
      instance.foregroundColor(mod.color);
    } else if (kind === 'border') {
      const borderOpts: BorderOptions = {};
      if (mod.widthNum !== undefined) borderOpts.width = mod.widthNum;
      if (mod.color !== undefined) borderOpts.color = mod.color;
      if (mod.radius !== undefined) borderOpts.radius = mod.radius;
      if (mod.style === 'dashed') borderOpts.style = BorderStyle.Dashed;
      else if (mod.style === 'dotted') borderOpts.style = BorderStyle.Dotted;
      else if (mod.style === 'solid') borderOpts.style = BorderStyle.Solid;
      instance.border(borderOpts);
    } else if (kind === 'borderRadius') {
      if (mod.radius !== undefined) {
        instance.borderRadius(mod.radius);
      } else {
        const radii: BorderRadiuses = {
          topLeft: mod.topLeft !== undefined ? mod.topLeft : 0,
          topRight: mod.topRight !== undefined ? mod.topRight : 0,
          bottomLeft: mod.bottomLeft !== undefined ? mod.bottomLeft : 0,
          bottomRight: mod.bottomRight !== undefined ? mod.bottomRight : 0
        };
        instance.borderRadius(radii);
      }
    } else if (kind === 'opacity' && mod.numVal !== undefined) {
      instance.opacity(mod.numVal);
    } else if (kind === 'shadow') {
      const shadowOpts: ShadowOptions = {
        radius: mod.radius !== undefined ? mod.radius : 8
      };
      if (mod.color !== undefined) shadowOpts.color = mod.color;
      if (mod.offsetX !== undefined) shadowOpts.offsetX = mod.offsetX;
      if (mod.offsetY !== undefined) shadowOpts.offsetY = mod.offsetY;
      if (mod.fill !== undefined) shadowOpts.fill = mod.fill;
      instance.shadow(shadowOpts);
    } else if (kind === 'backdropBlur' && mod.numVal !== undefined) {
      instance.backdropBlur(mod.numVal);
    } else if (kind === 'clip' && mod.boolVal !== undefined) {
      instance.clip(mod.boolVal);
    } else if (kind === 'enabled' && mod.boolVal !== undefined) {
      instance.enabled(mod.boolVal);
    } else if (kind === 'visibility') {
      if (mod.strVal === 'hidden') {
        instance.visibility(Visibility.Hidden);
      } else if (mod.strVal === 'none') {
        instance.visibility(Visibility.None);
      } else {
        instance.visibility(Visibility.Visible);
      }
    } else if (kind === 'aspectRatio' && mod.numVal !== undefined && mod.numVal > 0) {
      instance.aspectRatio(mod.numVal);
    } else if (kind === 'id' && mod.strVal !== undefined && mod.strVal.length > 0) {
      instance.id(mod.strVal);
    } else if (kind === 'onClick' && allowClick) {
      instance.onClick(() => {
        emit(nodeId, 'modifier:onClick', true);
      });
    } else if (kind === 'onAppear' && allowAppear) {
      instance.onAppear(() => {
        emit(nodeId, 'modifier:onAppear', true);
      });
    } else if (kind === 'onDisappear') {
      instance.onDisAppear(() => {
        emit(nodeId, 'modifier:onDisappear', true);
      });
    }
  }
}

export class ArkNodeModifier<T extends CommonMethod<T>> implements AttributeModifier<T> {
  private readonly modifiers: ArkModifierEntry[];
  private readonly nodeId: string;
  private readonly emit: (nodeId: string, event: string, value: Object) => void;
  private readonly allowClick: boolean;
  private readonly allowAppear: boolean;
  private readonly isRtl: boolean;

  constructor(
    modifiers: ArkModifierEntry[],
    nodeId: string,
    emit: (nodeId: string, event: string, value: Object) => void,
    allowClick: boolean = true,
    allowAppear: boolean = true,
    isRtl: boolean = false
  ) {
    this.modifiers = modifiers;
    this.nodeId = nodeId;
    this.emit = emit;
    this.allowClick = allowClick;
    this.allowAppear = allowAppear;
    this.isRtl = isRtl;
  }

  public applyNormalAttribute(instance: T): void {
    applyArkCommonModifiers<T>(
      instance,
      this.modifiers,
      this.nodeId,
      this.emit,
      this.allowClick,
      this.allowAppear,
      this.isRtl
    );
  }
}

export class ArkButtonModifier implements AttributeModifier<ButtonAttribute> {
  private readonly modifiers: ArkModifierEntry[];
  private readonly nodeId: string;
  private readonly emit: (nodeId: string, event: string, value: Object) => void;
  private readonly fontSize?: number;
  private readonly fontColor?: string;
  private readonly fontWeight?: FontWeight | number;
  private readonly isRtl: boolean;
  private readonly isCircle: boolean;

  constructor(
    modifiers: ArkModifierEntry[],
    nodeId: string,
    emit: (nodeId: string, event: string, value: Object) => void,
    fontSize?: number,
    fontColor?: string,
    fontWeight?: FontWeight | number,
    isRtl: boolean = false,
    isCircle: boolean = false
  ) {
    this.modifiers = modifiers;
    this.nodeId = nodeId;
    this.emit = emit;
    this.fontSize = fontSize;
    this.fontColor = fontColor;
    this.fontWeight = fontWeight;
    this.isRtl = isRtl;
    this.isCircle = isCircle;
  }

  public applyNormalAttribute(instance: ButtonAttribute): void {
    if (this.isCircle && !hasModifier(this.modifiers, 'padding')) {
      instance.padding(0);
    }
    if (this.fontSize !== undefined) {
      instance.fontSize(this.fontSize);
    }
    if (this.fontColor !== undefined) {
      instance.fontColor(this.fontColor);
    }
    if (this.fontWeight !== undefined) {
      instance.fontWeight(this.fontWeight);
    }
    applyArkCommonModifiers<ButtonAttribute>(
      instance,
      this.modifiers,
      this.nodeId,
      this.emit,
      false,
      true,
      this.isRtl
    );
  }
}
