import { ColorMetrics } from '@kit.ArkUI';
import { RNComponentContext } from '@rnoh/react-native-openharmony';

export interface ArkModifierEntry {
  type: string;
  numVal?: number;
  strVal?: string;
  boolVal?: boolean;
  widthNum?: number;
  widthStr?: string;
  heightNum?: number;
  heightStr?: string;
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  x?: number;
  y?: number;
  color?: string;
  radius?: number;
  topLeft?: number;
  topRight?: number;
  bottomLeft?: number;
  bottomRight?: number;
  style?: string;
  offsetX?: number;
  offsetY?: number;
  fill?: boolean;
  duration?: number;
  curve?: string;
  delay?: number;
  iterations?: number;
  playMode?: string;
}

export interface ArkDividerSpec {
  strokeWidth?: number;
  color?: string;
  startMargin?: number;
  endMargin?: number;
}

export interface ArkSegmentOption {
  text: string;
  enabled?: boolean;
}

export interface ArkSelectOptionItem {
  value: string;
  icon?: string;
}

export interface ArkMenuItemNode {
  id: string;
  title: string;
  labelInfo?: string;
  icon?: string;
  selected?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  subitems?: ArkMenuItemNode[];
}

export interface ArkGaugeStop {
  color: string;
  weight: number;
}

export interface ArkChipItemSpec {
  label: string;
  allowClose?: boolean;
}

export interface ArkActionSheetItem {
  id: string;
  title: string;
}

export interface ArkDialogButtonSpec {
  value: string;
  fontColor?: string;
  backgroundColor?: string;
  actionId?: string;
}

export interface ArkNodeProps {
  // Layout & container
  space?: number;
  alignItems?: string;
  justifyContent?: string;
  alignContent?: string;
  reverse?: boolean;
  scrollable?: string;
  scrollBar?: string;
  scrollBarColor?: string;
  scrollBarWidth?: number;
  edgeEffect?: string;
  enableScrollInteraction?: boolean;
  nestedScroll?: string;
  insideRefresh?: boolean;
  minNum?: number;
  minStr?: string;
  vertical?: boolean;
  strokeWidth?: number;
  lineCap?: string;
  // List
  initialIndex?: number;
  listDirection?: string;
  lanes?: number;
  divider?: ArkDividerSpec;
  sticky?: string;
  chainAnimation?: boolean;
  selected?: boolean;
  selectable?: boolean;
  editable?: boolean;
  // RNHostView slot
  slotId?: string;
  slotWidth?: number;
  slotHeight?: number;
  matchContentsHorizontal?: boolean;
  matchContentsVertical?: boolean;
  // Display: Text / SymbolGlyph / Image
  accessibilityText?: string;
  text?: string;
  name?: string;
  group?: string;
  fontSize?: number;
  fontColor?: string;
  fontColors?: string[];
  fontWeight?: string;
  fontWeightNum?: number;
  fontStyle?: string;
  fontFamily?: string;
  textAlign?: string;
  maxLines?: number;
  textOverflow?: string;
  lineHeight?: number;
  letterSpacing?: number;
  decorationType?: string;
  decorationColor?: string;
  textCase?: string;
  copyOption?: string;
  renderingStrategy?: string;
  effectStrategy?: string;
  source?: string;
  objectFit?: string;
  interpolation?: string;
  renderMode?: string;
  fillColor?: string;
  alt?: string;
  autoResize?: boolean;
  draggable?: boolean;
  // Controls: Button / Toggle / Checkbox / Slider / SegmentButton / Select
  label?: string;
  buttonType?: string;
  buttonStyle?: string;
  controlSize?: string;
  role?: string;
  stateEffect?: boolean;
  toggleType?: string;
  isOn?: boolean;
  select?: boolean;
  selectedColor?: string;
  unselectedColor?: string;
  switchPointColor?: string;
  shape?: string;
  markColor?: string;
  markSize?: number;
  markStrokeWidth?: number;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  sliderStyle?: string;
  direction?: string;
  showSteps?: boolean;
  showTips?: boolean;
  blockColor?: string;
  trackColor?: string;
  trackThickness?: number;
  segmentType?: string;
  segmentOptions?: ArkSegmentOption[];
  selectedIndex?: number;
  tintColor?: string;
  backgroundColor?: string;
  selectedFontColor?: string;
  selectedBackgroundColor?: string;
  disabled?: boolean;
  selectOptions?: ArkSelectOptionItem[];
  selectValue?: string;
  selectedOptionBgColor?: string;
  selectedOptionFontColor?: string;
  optionBgColor?: string;
  optionFontColor?: string;
  arrowPosition?: string;
  // Inputs: TextInput / Search
  placeholder?: string;
  inputType?: string;
  enterKeyType?: string;
  maxLength?: number;
  placeholderColor?: string;
  caretColor?: string;
  showPasswordIcon?: boolean;
  showUnderline?: boolean;
  cancelButton?: string;
  searchButton?: string;
  enableKeyboardOnFocus?: boolean;
  selectAllOnFocus?: boolean;
  defaultFocus?: boolean;
  readOnly?: boolean;
  // Feedback: Progress / LoadingProgress
  total?: number;
  progressType?: string;
  color?: string;
  scaleCount?: number;
  scaleWidth?: number;
  enableSmoothEffect?: boolean;
  enableLoading?: boolean;
  // Overlays: Sheet / Menu
  isPresented?: boolean;
  detents?: string[];
  detentNums?: number[];
  dragBar?: boolean;
  showClose?: boolean;
  title?: string;
  subtitle?: string;
  preferType?: string;
  enableOutsideInteractive?: boolean;
  maskColor?: string;
  dismissOnBack?: boolean;
  dismissOnOutside?: boolean;
  menuItems?: ArkMenuItemNode[];
  menuOpen?: boolean;
  trigger?: string;
  placement?: string;
  // Phase 2: Flex / Grid / Tabs / Swiper / Refresh
  flexDirection?: string;
  flexWrap?: string;
  alignContentFlex?: string;
  mainSpace?: number;
  crossSpace?: number;
  columnsTemplate?: string;
  rowsTemplate?: string;
  columnsGap?: number;
  rowsGap?: number;
  rowStart?: number;
  rowEnd?: number;
  columnStart?: number;
  columnEnd?: number;
  barPosition?: string;
  barMode?: string;
  barWidthNum?: number;
  barWidthStr?: string;
  barHeight?: number;
  animationDuration?: number;
  scrollableBool?: boolean;
  tabTitle?: string;
  tabIcon?: string;
  autoPlay?: boolean;
  interval?: number;
  indicator?: boolean;
  loop?: boolean;
  duration?: number;
  itemSpace?: number;
  displayCount?: number;
  disableSwipe?: boolean;
  refreshing?: boolean;
  refreshGen?: number;
  promptText?: string;
  pullDownRatio?: number;
  refreshOffset?: number;
  pullToRefresh?: boolean;
  // Phase 2: Badge / Marquee / Gauge / DataPanel / QRCode
  badgeCount?: number;
  badgeText?: string;
  badgeMaxCount?: number;
  badgePosition?: string;
  badgeColor?: string;
  badgeTextColor?: string;
  badgeSize?: number;
  badgeFontSize?: number;
  marqueeStart?: boolean;
  marqueeStep?: number;
  marqueeLoop?: number;
  fromStart?: boolean;
  src?: string;
  allowScale?: boolean;
  startAngle?: number;
  endAngle?: number;
  gaugeStops?: ArkGaugeStop[];
  values?: number[];
  panelType?: string;
  closeEffect?: boolean;
  valueColors?: string[];
  trackBackgroundColor?: string;
  qrValue?: string;
  contentOpacity?: number;
  // Phase 2: TextArea / Radio / CheckboxGroup / Chip / ChipGroup / Counter / Rating / Pickers
  showCounter?: boolean;
  radioValue?: string;
  checked?: boolean;
  checkedBackgroundColor?: string;
  uncheckedBorderColor?: string;
  indicatorColor?: string;
  indicatorType?: string;
  selectAll?: boolean;
  chipSize?: string;
  activated?: boolean;
  activatedBackgroundColor?: string;
  activatedFontColor?: string;
  allowClose?: boolean;
  chipItems?: ArkChipItemSpec[];
  selectedIndexes?: number[];
  multiple?: boolean;
  itemSpaceNum?: number;
  enableInc?: boolean;
  enableDec?: boolean;
  rating?: number;
  isIndicator?: boolean;
  stars?: number;
  stepSize?: number;
  pickerRange?: string[];
  pickerMultiRange?: string[][];
  selectedIndices?: number[];
  canLoop?: boolean;
  defaultPickerItemHeight?: number;
  startTimestamp?: number;
  endTimestamp?: number;
  selectedTimestamp?: number;
  lunar?: boolean;
  lunarSwitch?: boolean;
  timeFormat?: string;
  useMilitaryTime?: boolean;
  hintRadius?: number;
  edgeAlign?: string;
  // Phase 2: Popup / AlertDialog / ActionSheet / CustomDialog / Toast
  popupOpen?: boolean;
  message?: string;
  enableArrow?: boolean;
  popupColor?: string;
  mask?: boolean;
  autoCancel?: boolean;
  radiusNum?: number;
  primaryButton?: ArkDialogButtonSpec;
  secondaryButton?: ArkDialogButtonSpec;
  confirmButton?: ArkDialogButtonSpec;
  dialogAlignment?: string;
  sheets?: ArkActionSheetItem[];
  confirmText?: string;
  cornerRadius?: number;
  dialogWidthStr?: string;
  dialogWidthNum?: number;
  toastTrigger?: number;
  toastBottom?: number;
  toastShowMode?: string;
  toastTextColor?: string;
  // Event subscription flags
  hasOnClick?: boolean;
  hasOnScroll?: boolean;
  hasOnScrollEdge?: boolean;
  hasOnReachStart?: boolean;
  hasOnReachEnd?: boolean;
  hasOnScrollIndex?: boolean;
  hasOnSelect?: boolean;
  hasOnChange?: boolean;
  hasOnSubmit?: boolean;
  hasOnFocus?: boolean;
  hasOnBlur?: boolean;
  hasOnEditChange?: boolean;
  hasOnSelectionChange?: boolean;
  hasOnComplete?: boolean;
  hasOnError?: boolean;
  hasOnDismiss?: boolean;
  hasOnAppear?: boolean;
  hasOnDisappear?: boolean;
  hasOnTabBarClick?: boolean;
  hasOnRefreshing?: boolean;
  hasOnStateChange?: boolean;
  hasOnStart?: boolean;
  hasOnBounce?: boolean;
  hasOnFinish?: boolean;
  hasOnClose?: boolean;
  hasOnInc?: boolean;
  hasOnDec?: boolean;
  hasOnAction?: boolean;
  hasOnAreaChange?: boolean;
}

export interface ArkNode {
  id: string;
  type: string;
  props: ArkNodeProps;
  modifiers: ArkModifierEntry[];
  children: ArkNode[];
  extraChildren?: ArkNode[];
  headerNode?: ArkNode;
  footerNode?: ArkNode;
}

export interface ArkCommand {
  seq: number;
  nodeId: string;
  method: string;
  x?: number;
  y?: number;
  dx?: number;
  dy?: number;
  index?: number;
  animated?: boolean;
  edge?: string;
  align?: string;
  start?: number;
  end?: number;
  position?: number;
}

export class ArkEventPayload {
  public nodeId: string;
  public event: string;
  public value: Object;

  constructor(nodeId: string, event: string, value: Object) {
    this.nodeId = nodeId;
    this.event = event;
    this.value = value;
  }
}

export class ArkLayoutPayload {
  public width: number;
  public height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }
}

export class ArkSlotFramePayload {
  public width: number;
  public offsetX: number;
  public offsetY: number;
  public hasWidth: boolean;

  constructor(width: number, offsetX: number, offsetY: number, hasWidth: boolean) {
    this.width = width;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.hasWidth = hasWidth;
  }
}

export class ArkScrollPayload {
  public xOffset: number;
  public yOffset: number;

  constructor(xOffset: number, yOffset: number) {
    this.xOffset = xOffset;
    this.yOffset = yOffset;
  }
}

export class ArkScrollIndexPayload {
  public start: number;
  public end: number;
  public center: number;

  constructor(start: number, end: number, center: number) {
    this.start = start;
    this.end = end;
    this.center = center;
  }
}

export class ArkImageCompletePayload {
  public width: number;
  public height: number;
  public loadingStatus: number;

  constructor(width: number, height: number, loadingStatus: number) {
    this.width = width;
    this.height = height;
    this.loadingStatus = loadingStatus;
  }
}

export class ArkSliderPayload {
  public value: number;
  public mode: string;

  constructor(value: number, mode: string) {
    this.value = value;
    this.mode = mode;
  }
}

export class ArkSelectPayload {
  public index: number;
  public value: string;

  constructor(index: number, value: string) {
    this.index = index;
    this.value = value;
  }
}

export class ArkSubmitPayload {
  public enterKey: number;
  public value: string;

  constructor(enterKey: number, value: string) {
    this.enterKey = enterKey;
    this.value = value;
  }
}

export class ArkSelectionPayload {
  public start: number;
  public end: number;

  constructor(start: number, end: number) {
    this.start = start;
    this.end = end;
  }
}

export class ArkCheckboxGroupPayload {
  public name: string[];
  public status: string;

  constructor(name: string[], status: string) {
    this.name = name;
    this.status = status;
  }
}

export class ArkTextPickerPayload {
  public value: string | string[];
  public index: number | number[];

  constructor(value: string | string[], index: number | number[]) {
    this.value = value;
    this.index = index;
  }
}

export class ArkTimePayload {
  public hour: number;
  public minute: number;
  public second: number;
  public timestamp: number;

  constructor(hour: number, minute: number, second: number, timestamp: number) {
    this.hour = hour;
    this.minute = minute;
    this.second = second;
    this.timestamp = timestamp;
  }
}

export interface ArkHostBridge {
  ctx: RNComponentContext;
  isDark: boolean;
  isRtl: boolean;
  isMatchVertical: boolean;
  hostElemId: string;
  topAvoidVp: number;
  activeSheetTopVp: number;
  emit: (nodeId: string, event: string, value: Object) => void;
  getNode: (nodeId: string) => ArkNode | undefined;
  defaultFocusId: (nodeId: string) => string;
  getScroller: (nodeId: string) => Scroller;
  getListScroller: (nodeId: string) => ListScroller;
  getTextInputController: (nodeId: string) => TextInputController;
  getTextAreaController: (nodeId: string) => TextAreaController;
  getSearchController: (nodeId: string) => SearchController;
  getTabsController: (nodeId: string) => TabsController;
  getSwiperController: (nodeId: string) => SwiperController;
  setFocused: (nodeId: string, focused: boolean) => void;
  getSlotTag: (slotId: string) => number;
  getUIContext: () => UIContext;
  subscribeRevision: (listener: () => void) => () => void;
  subscribeSlotVersion: (listener: () => void) => () => void;
  subscribeSheetGeometry: (listener: () => void) => () => void;
  notifySheetGeometry: () => void;
}

export function safeColorMetrics(color: string, fallback: string): ColorMetrics {
  try {
    return ColorMetrics.resourceColor(color);
  } catch (_error) {
    return ColorMetrics.resourceColor(fallback);
  }
}

export function parseAlignment(value?: string): Alignment {
  if (value === 'topStart') return Alignment.TopStart;
  if (value === 'top') return Alignment.Top;
  if (value === 'topEnd') return Alignment.TopEnd;
  if (value === 'start') return Alignment.Start;
  if (value === 'center') return Alignment.Center;
  if (value === 'end') return Alignment.End;
  if (value === 'bottomStart') return Alignment.BottomStart;
  if (value === 'bottom') return Alignment.Bottom;
  if (value === 'bottomEnd') return Alignment.BottomEnd;
  return Alignment.Center;
}

export function parseHorizontalAlign(value?: string): HorizontalAlign {
  if (value === 'start') return HorizontalAlign.Start;
  if (value === 'end') return HorizontalAlign.End;
  if (value === 'center') return HorizontalAlign.Center;
  return HorizontalAlign.Start;
}

export function parseVerticalAlign(value?: string): VerticalAlign {
  if (value === 'top') return VerticalAlign.Top;
  if (value === 'bottom') return VerticalAlign.Bottom;
  return VerticalAlign.Center;
}

export function parseFlexAlign(value?: string): FlexAlign {
  if (value === 'center') return FlexAlign.Center;
  if (value === 'end') return FlexAlign.End;
  if (value === 'spaceBetween') return FlexAlign.SpaceBetween;
  if (value === 'spaceAround') return FlexAlign.SpaceAround;
  if (value === 'spaceEvenly') return FlexAlign.SpaceEvenly;
  return FlexAlign.Start;
}

export function parseItemAlign(value?: string): ItemAlign {
  if (value === 'start') return ItemAlign.Start;
  if (value === 'center') return ItemAlign.Center;
  if (value === 'end') return ItemAlign.End;
  if (value === 'stretch') return ItemAlign.Stretch;
  if (value === 'baseline') return ItemAlign.Baseline;
  return ItemAlign.Auto;
}

export function parseFontWeight(weightStr?: string, weightNum?: number): FontWeight | number {
  if (weightNum !== undefined && Number.isFinite(weightNum)) {
    return weightNum;
  }
  if (weightStr === 'lighter') return FontWeight.Lighter;
  if (weightStr === 'regular') return FontWeight.Regular;
  if (weightStr === 'medium') return FontWeight.Medium;
  if (weightStr === 'bold') return FontWeight.Bold;
  if (weightStr === 'bolder') return FontWeight.Bolder;
  return FontWeight.Normal;
}

export function parseTextAlign(value?: string): TextAlign {
  if (value === 'center') return TextAlign.Center;
  if (value === 'end') return TextAlign.End;
  if (value === 'justify') return TextAlign.JUSTIFY;
  return TextAlign.Start;
}

export function parseTextOverflow(value?: string): TextOverflow {
  if (value === 'clip') return TextOverflow.Clip;
  if (value === 'ellipsis') return TextOverflow.Ellipsis;
  if (value === 'marquee') return TextOverflow.MARQUEE;
  return TextOverflow.None;
}

export function parseTextCase(value?: string): TextCase {
  if (value === 'lowerCase') return TextCase.LowerCase;
  if (value === 'upperCase') return TextCase.UpperCase;
  return TextCase.Normal;
}

export function parseCopyOption(value?: string): CopyOptions {
  if (value === 'inApp') return CopyOptions.InApp;
  if (value === 'localDevice') return CopyOptions.LocalDevice;
  return CopyOptions.None;
}

export function parseDecorationType(value?: string): TextDecorationType {
  if (value === 'underline') return TextDecorationType.Underline;
  if (value === 'lineThrough') return TextDecorationType.LineThrough;
  if (value === 'overline') return TextDecorationType.Overline;
  return TextDecorationType.None;
}

export function parseScrollBarState(value?: string): BarState {
  if (value === 'on') return BarState.On;
  if (value === 'off') return BarState.Off;
  return BarState.Auto;
}

export function parseEdgeEffect(value?: string): EdgeEffect {
  if (value === 'fade') return EdgeEffect.Fade;
  if (value === 'none') return EdgeEffect.None;
  return EdgeEffect.Spring;
}

export function parseImageFit(value?: string): ImageFit {
  if (value === 'contain') return ImageFit.Contain;
  if (value === 'auto') return ImageFit.Auto;
  if (value === 'fill') return ImageFit.Fill;
  if (value === 'scaleDown') return ImageFit.ScaleDown;
  if (value === 'none') return ImageFit.None;
  return ImageFit.Cover;
}

export function parseImageInterpolation(value?: string): ImageInterpolation {
  if (value === 'low') return ImageInterpolation.Low;
  if (value === 'medium') return ImageInterpolation.Medium;
  if (value === 'high') return ImageInterpolation.High;
  return ImageInterpolation.None;
}

export function parseSliderChangeMode(mode: SliderChangeMode): string {
  if (mode === SliderChangeMode.Begin) return 'begin';
  if (mode === SliderChangeMode.Moving) return 'moving';
  if (mode === SliderChangeMode.End) return 'end';
  return 'click';
}

export function parsePlacement(value?: string): Placement {
  if (value === 'bottom') return Placement.Bottom;
  if (value === 'bottomRight') return Placement.BottomRight;
  if (value === 'top') return Placement.Top;
  if (value === 'topLeft') return Placement.TopLeft;
  if (value === 'topRight') return Placement.TopRight;
  if (value === 'left') return Placement.Left;
  if (value === 'right') return Placement.Right;
  return Placement.BottomLeft;
}

export function parseCurve(value?: string): Curve {
  if (value === 'linear') return Curve.Linear;
  if (value === 'ease') return Curve.Ease;
  if (value === 'easeIn') return Curve.EaseIn;
  if (value === 'easeOut') return Curve.EaseOut;
  if (value === 'fastOutSlowIn') return Curve.FastOutSlowIn;
  if (value === 'sharp') return Curve.Sharp;
  if (value === 'smooth') return Curve.Smooth;
  return Curve.EaseInOut;
}
