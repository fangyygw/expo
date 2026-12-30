import type { ReactNode, Ref } from 'react';
import type { ColorValue, LayoutChangeEvent, StyleProp, ViewProps, ViewStyle } from 'react-native';
import type { ArkAlignment, ArkItemAlign, ArkLength, ArkModifier } from './modifiers/types';

export interface ArkBaseProps {
  modifiers?: Array<ArkModifier | false | null | undefined>;
}

export interface HostProps extends Pick<ViewProps, 'accessible' | 'accessibilityLabel' | 'onLayout' | 'pointerEvents'> {
  colorScheme?: 'light' | 'dark';
  layoutDirection?: 'ltr' | 'rtl';
  matchContents?: boolean | { horizontal?: boolean; vertical?: boolean };
  onLayoutContent?: (event: { width: number; height: number }) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  hostTheme?: Record<string, unknown>;
  children?: ReactNode;
}

export interface RNHostViewProps extends ArkBaseProps {
  matchContents?: boolean | { horizontal?: boolean; vertical?: boolean };
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
  children?: ReactNode;
}

export type ArkFlexAlign =
  | 'start'
  | 'center'
  | 'end'
  | 'spaceBetween'
  | 'spaceAround'
  | 'spaceEvenly';

export interface ColumnProps extends ArkBaseProps {
  space?: number;
  alignItems?: 'start' | 'center' | 'end';
  justifyContent?: ArkFlexAlign;
  reverse?: boolean;
  children?: ReactNode;
}

export interface RowProps extends ArkBaseProps {
  space?: number;
  alignItems?: 'top' | 'center' | 'bottom';
  justifyContent?: ArkFlexAlign;
  reverse?: boolean;
  children?: ReactNode;
}

export interface StackProps extends ArkBaseProps {
  alignContent?: ArkAlignment;
  children?: ReactNode;
}

export interface ScrollRef {
  scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void;
  scrollBy: (options: { dx?: number; dy?: number }) => void;
  scrollEdge: (edge: 'top' | 'bottom' | 'start' | 'end') => void;
}

export interface ScrollProps extends ArkBaseProps {
  scrollable?: 'vertical' | 'horizontal' | 'none';
  scrollBar?: 'on' | 'auto' | 'off';
  scrollBarColor?: ColorValue;
  scrollBarWidth?: number;
  edgeEffect?: 'spring' | 'fade' | 'none';
  enableScrollInteraction?: boolean;
  nestedScroll?: 'selfOnly' | 'selfFirst' | 'parentFirst' | 'parallel';
  onScroll?: (event: { xOffset: number; yOffset: number }) => void;
  onScrollEdge?: (edge: string) => void;
  onReachStart?: () => void;
  onReachEnd?: () => void;
  ref?: Ref<ScrollRef>;
  children?: ReactNode;
}

export interface BlankProps extends ArkBaseProps {
  min?: ArkLength;
  color?: ColorValue;
}

export interface DividerProps extends ArkBaseProps {
  vertical?: boolean;
  strokeWidth?: number;
  color?: ColorValue;
  lineCap?: 'butt' | 'round' | 'square';
}

export interface ArkListDivider {
  strokeWidth?: number;
  color?: ColorValue;
  startMargin?: number;
  endMargin?: number;
}

export interface ListRef extends ScrollRef {
  scrollToIndex: (options: {
    index: number;
    animated?: boolean;
    align?: 'start' | 'center' | 'end' | 'auto';
  }) => void;
}

export interface ListProps extends ArkBaseProps {
  space?: number;
  initialIndex?: number;
  listDirection?: 'vertical' | 'horizontal';
  lanes?: number;
  divider?: ArkListDivider;
  scrollBar?: 'on' | 'auto' | 'off';
  edgeEffect?: 'spring' | 'fade' | 'none';
  sticky?: 'none' | 'header' | 'footer' | 'both';
  chainAnimation?: boolean;
  nestedScroll?: 'selfOnly' | 'selfFirst' | 'parentFirst' | 'parallel';
  onScrollIndex?: (event: { start: number; end: number; center: number }) => void;
  onReachStart?: () => void;
  onReachEnd?: () => void;
  ref?: Ref<ListRef>;
  children?: ReactNode;
}

export interface ListItemProps extends ArkBaseProps {
  selected?: boolean;
  selectable?: boolean;
  onSelect?: (selected: boolean) => void;
  children?: ReactNode;
}

export interface ListItemGroupProps extends ArkBaseProps {
  header?: ReactNode;
  footer?: ReactNode;
  space?: number;
  divider?: ArkListDivider;
  children?: ReactNode;
}

export type ArkFontWeight = 'lighter' | 'normal' | 'regular' | 'medium' | 'bold' | 'bolder' | number;

export interface TextProps extends ArkBaseProps {
  children?: ReactNode;
  fontSize?: number;
  fontColor?: ColorValue;
  fontWeight?: ArkFontWeight;
  fontStyle?: 'normal' | 'italic';
  fontFamily?: string;
  textAlign?: 'start' | 'center' | 'end' | 'justify';
  maxLines?: number;
  textOverflow?: 'none' | 'clip' | 'ellipsis' | 'marquee';
  lineHeight?: number;
  letterSpacing?: number;
  decoration?: {
    type: 'none' | 'underline' | 'lineThrough' | 'overline';
    color?: ColorValue;
  };
  textCase?: 'normal' | 'lowerCase' | 'upperCase';
  copyOption?: 'none' | 'inApp' | 'localDevice';
}

export interface SymbolGlyphProps extends ArkBaseProps {
  name: string;
  fontSize?: number;
  fontColor?: ColorValue | ColorValue[];
  fontWeight?: ArkFontWeight;
  renderingStrategy?: 'single' | 'multipleColor' | 'multipleOpacity';
  effectStrategy?: 'none' | 'scale' | 'hierarchical';
  accessibilityLabel?: string;
}

export interface ImageProps extends ArkBaseProps {
  source: string | { uri: string } | number;
  objectFit?: 'contain' | 'cover' | 'auto' | 'fill' | 'scaleDown' | 'none';
  interpolation?: 'none' | 'low' | 'medium' | 'high';
  renderMode?: 'original' | 'template';
  fillColor?: ColorValue;
  alt?: string;
  autoResize?: boolean;
  draggable?: boolean;
  accessibilityLabel?: string;
  onComplete?: (event: { width: number; height: number; loadingStatus: number }) => void;
  onError?: (event: { message: string }) => void;
}

export interface ButtonProps extends ArkBaseProps {
  label?: string;
  children?: ReactNode;
  type?: 'capsule' | 'normal' | 'circle';
  buttonStyle?: 'emphasized' | 'normal' | 'textual';
  controlSize?: 'normal' | 'small';
  role?: 'normal' | 'error';
  stateEffect?: boolean;
  fontSize?: number;
  fontColor?: ColorValue;
  fontWeight?: ArkFontWeight;
  onClick?: () => void;
}

export interface ToggleProps extends ArkBaseProps {
  type?: 'switch' | 'checkbox' | 'button';
  isOn: boolean;
  selectedColor?: ColorValue;
  switchPointColor?: ColorValue;
  onChange?: (isOn: boolean) => void;
  children?: ReactNode;
}

export interface CheckboxProps extends ArkBaseProps {
  name?: string;
  group?: string;
  select?: boolean;
  selectedColor?: ColorValue;
  unselectedColor?: ColorValue;
  shape?: 'circle' | 'roundedSquare';
  mark?: {
    strokeColor?: ColorValue;
    size?: number;
    strokeWidth?: number;
  };
  onChange?: (selected: boolean) => void;
}

export type ArkSliderChangeMode = 'begin' | 'moving' | 'end' | 'click';

export interface SliderProps extends ArkBaseProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  style?: 'outSet' | 'inSet' | 'none';
  direction?: 'horizontal' | 'vertical';
  reverse?: boolean;
  showSteps?: boolean;
  showTips?: boolean;
  blockColor?: ColorValue;
  trackColor?: ColorValue;
  selectedColor?: ColorValue;
  trackThickness?: number;
  onChange?: (value: number, mode: ArkSliderChangeMode) => void;
}

export interface SegmentButtonProps extends ArkBaseProps {
  type?: 'tab' | 'capsule';
  options: Array<string | { text: string; enabled?: boolean }>;
  selectedIndex: number;
  tintColor?: ColorValue;
  backgroundColor?: ColorValue;
  fontColor?: ColorValue;
  selectedFontColor?: ColorValue;
  selectedBackgroundColor?: ColorValue;
  disabled?: boolean;
  onChange?: (index: number) => void;
}

export interface SelectProps extends ArkBaseProps {
  options: Array<string | { value: string; icon?: string }>;
  selected?: number;
  value?: string;
  fontColor?: ColorValue;
  selectedOptionBgColor?: ColorValue;
  selectedOptionFontColor?: ColorValue;
  optionBgColor?: ColorValue;
  optionFontColor?: ColorValue;
  space?: number;
  arrowPosition?: 'end' | 'start';
  onSelect?: (index: number, value: string) => void;
}

export interface TextInputRef {
  focus: () => Promise<void> | void;
  blur: () => Promise<void> | void;
  clear: () => void;
  caretPosition: (position: number) => void;
  setSelection: (start: number, end: number) => Promise<void> | void;
  isFocused: () => boolean;
}

export interface TextInputProps extends ArkBaseProps {
  text?: string;
  placeholder?: string;
  type?: 'normal' | 'password' | 'email' | 'number' | 'phoneNumber' | 'numberDecimal' | 'url';
  enterKeyType?: 'go' | 'search' | 'send' | 'next' | 'done' | 'previous' | 'newLine';
  maxLength?: number;
  placeholderColor?: ColorValue;
  fontColor?: ColorValue;
  fontSize?: number;
  fontWeight?: ArkFontWeight;
  fontFamily?: string;
  lineHeight?: number;
  letterSpacing?: number;
  caretColor?: ColorValue;
  showPasswordIcon?: boolean;
  showUnderline?: boolean;
  cancelButton?: 'never' | 'always' | 'input';
  textAlign?: 'start' | 'center' | 'end' | 'justify';
  selectAllOnFocus?: boolean;
  defaultFocus?: boolean;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  onSubmit?: (enterKey: number, value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onEditChange?: (isEditing: boolean) => void;
  onSelectionChange?: (event: { start: number; end: number }) => void;
  onContentSizeChange?: (event: { width: number; height: number }) => void;
  ref?: Ref<TextInputRef>;
}

export interface SearchRef extends TextInputRef {}

export interface SearchProps extends ArkBaseProps {
  value?: string;
  placeholder?: string;
  searchButton?: string;
  placeholderColor?: ColorValue;
  fontColor?: ColorValue;
  fontSize?: number;
  caretColor?: ColorValue;
  cancelButton?: 'never' | 'always' | 'input';
  enableKeyboardOnFocus?: boolean;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  ref?: Ref<SearchRef>;
}

export interface ProgressProps extends ArkBaseProps {
  value: number;
  total?: number;
  type?: 'linear' | 'ring' | 'eclipse' | 'scaleRing' | 'capsule';
  color?: ColorValue;
  backgroundColor?: ColorValue;
  strokeWidth?: number;
  scaleCount?: number;
  scaleWidth?: number;
  enableSmoothEffect?: boolean;
}

export interface LoadingProgressProps extends ArkBaseProps {
  color?: ColorValue;
  enableLoading?: boolean;
}

export type ArkSheetDetent = 'medium' | 'large' | 'fitContent' | number;

export interface SheetProps extends ArkBaseProps {
  isPresented: boolean;
  onDismiss?: () => void;
  onAppear?: () => void;
  detents?: ArkSheetDetent[];
  dragBar?: boolean;
  showClose?: boolean;
  title?: string;
  subtitle?: string;
  backgroundColor?: ColorValue;
  maskColor?: ColorValue;
  cornerRadius?: number;
  dismissOnBack?: boolean;
  dismissOnOutside?: boolean;
  preferType?: 'bottom' | 'center' | 'popup';
  enableOutsideInteractive?: boolean;
  content: ReactNode;
  children?: ReactNode;
}

export interface ArkMenuItem {
  id: string;
  title: string;
  labelInfo?: string;
  icon?: string;
  selected?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  subitems?: ArkMenuItem[];
}

export interface MenuProps extends ArkBaseProps {
  items: ArkMenuItem[];
  title?: string;
  isOpen?: boolean;
  trigger?: 'click' | 'longPress' | 'controlled';
  placement?:
    | 'bottom'
    | 'bottomLeft'
    | 'bottomRight'
    | 'top'
    | 'topLeft'
    | 'topRight'
    | 'left'
    | 'right';
  onSelect?: (id: string) => void;
  onAppear?: () => void;
  onDisappear?: () => void;
  children?: ReactNode;
}

// --- Phase 2: Advanced Containers & Navigation ---

export interface FlexProps extends ArkBaseProps {
  direction?: 'row' | 'rowReverse' | 'column' | 'columnReverse';
  wrap?: 'noWrap' | 'wrap' | 'wrapReverse';
  justifyContent?: ArkFlexAlign;
  alignItems?: ArkItemAlign;
  alignContent?: ArkFlexAlign;
  space?: { main?: number; cross?: number };
  children?: ReactNode;
}

export interface GridProps extends ArkBaseProps {
  columnsTemplate?: string;
  rowsTemplate?: string;
  columnsGap?: number;
  rowsGap?: number;
  scrollBar?: 'on' | 'auto' | 'off';
  edgeEffect?: 'spring' | 'fade' | 'none';
  nestedScroll?: 'selfOnly' | 'selfFirst' | 'parentFirst' | 'parallel';
  ref?: Ref<ScrollRef>;
  children?: ReactNode;
}

export interface GridItemProps extends ArkBaseProps {
  rowStart?: number;
  rowEnd?: number;
  columnStart?: number;
  columnEnd?: number;
  selected?: boolean;
  selectable?: boolean;
  children?: ReactNode;
}

export interface TabsRef {
  changeIndex: (index: number) => void;
}

export interface TabsProps extends ArkBaseProps {
  barPosition?: 'start' | 'end';
  index?: number;
  vertical?: boolean;
  scrollable?: boolean;
  barMode?: 'fixed' | 'scrollable';
  barWidth?: ArkLength;
  barHeight?: number;
  animationDuration?: number;
  onChange?: (index: number) => void;
  onTabBarClick?: (index: number) => void;
  ref?: Ref<TabsRef>;
  children?: ReactNode;
}

export interface TabContentProps extends ArkBaseProps {
  tabBar?: string | ReactNode;
  children?: ReactNode;
}

export interface SwiperRef {
  changeIndex: (index: number, animated?: boolean) => void;
  showNext: () => void;
  showPrevious: () => void;
}

export interface SwiperProps extends ArkBaseProps {
  index?: number;
  autoPlay?: boolean;
  interval?: number;
  indicator?: boolean;
  loop?: boolean;
  duration?: number;
  vertical?: boolean;
  itemSpace?: number;
  displayCount?: number;
  disableSwipe?: boolean;
  onChange?: (index: number) => void;
  ref?: Ref<SwiperRef>;
  children?: ReactNode;
}

export type ArkRefreshState = 'inactive' | 'drag' | 'overDrag' | 'refresh' | 'done';

export interface RefreshProps extends ArkBaseProps {
  refreshing: boolean;
  refreshGen?: number;
  promptText?: string;
  pullDownRatio?: number;
  refreshOffset?: number;
  pullToRefresh?: boolean;
  onStateChange?: (state: ArkRefreshState) => void;
  onRefreshing?: () => void;
  children?: ReactNode;
}

// --- Phase 2: Display & Data Visualization ---

export interface BadgeProps extends ArkBaseProps {
  count?: number;
  value?: string;
  maxCount?: number;
  position?: 'rightTop' | 'right' | 'left';
  badgeColor?: ColorValue;
  color?: ColorValue;
  badgeSize?: number;
  fontSize?: number;
  children?: ReactNode;
}

export interface MarqueeProps extends ArkBaseProps {
  src: string;
  start?: boolean;
  step?: number;
  loop?: number;
  fromStart?: boolean;
  fontColor?: ColorValue;
  fontSize?: number;
  fontWeight?: ArkFontWeight;
  allowScale?: boolean;
  onStart?: () => void;
  onBounce?: () => void;
  onFinish?: () => void;
}

export interface ArkGaugeStop {
  color: ColorValue;
  weight: number;
}

export interface GaugeProps extends ArkBaseProps {
  value: number;
  min?: number;
  max?: number;
  startAngle?: number;
  endAngle?: number;
  strokeWidth?: number;
  colors?: ColorValue | ArkGaugeStop[];
  children?: ReactNode;
}

export interface DataPanelProps extends ArkBaseProps {
  values: number[];
  max?: number;
  type?: 'circle' | 'line';
  closeEffect?: boolean;
  valueColors?: ColorValue[];
  trackBackgroundColor?: ColorValue;
  strokeWidth?: number;
}

export interface QRCodeProps extends ArkBaseProps {
  value: string;
  color?: ColorValue;
  backgroundColor?: ColorValue;
  contentOpacity?: number;
}

// --- Phase 2: Forms & Pickers ---

export interface TextAreaRef extends TextInputRef {}

export interface TextAreaProps extends ArkBaseProps {
  text?: string;
  placeholder?: string;
  enterKeyType?: 'go' | 'search' | 'send' | 'next' | 'done' | 'previous' | 'newLine';
  maxLength?: number;
  maxLines?: number;
  showCounter?: boolean;
  placeholderColor?: ColorValue;
  fontColor?: ColorValue;
  fontSize?: number;
  fontWeight?: ArkFontWeight;
  fontFamily?: string;
  lineHeight?: number;
  letterSpacing?: number;
  caretColor?: ColorValue;
  textAlign?: 'start' | 'center' | 'end' | 'justify';
  defaultFocus?: boolean;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  onSubmit?: (enterKey: number, value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onEditChange?: (isEditing: boolean) => void;
  onSelectionChange?: (event: { start: number; end: number }) => void;
  onContentSizeChange?: (event: { width: number; height: number }) => void;
  ref?: Ref<TextAreaRef>;
}

export interface RadioProps extends ArkBaseProps {
  value: string;
  group: string;
  checked: boolean;
  indicatorType?: 'tick' | 'dot';
  checkedBackgroundColor?: ColorValue;
  uncheckedBorderColor?: ColorValue;
  indicatorColor?: ColorValue;
  onChange?: (checked: boolean) => void;
}

export interface CheckboxGroupChangeEvent {
  name: string[];
  status: 'all' | 'part' | 'none';
}

export interface CheckboxGroupProps extends ArkBaseProps {
  group: string;
  selectAll?: boolean;
  selectedColor?: ColorValue;
  unselectedColor?: ColorValue;
  shape?: 'circle' | 'roundedSquare';
  onChange?: (event: CheckboxGroupChangeEvent) => void;
}

export interface ChipProps extends ArkBaseProps {
  label: string;
  size?: 'normal' | 'small';
  enabled?: boolean;
  activated?: boolean;
  allowClose?: boolean;
  fontColor?: ColorValue;
  activatedFontColor?: ColorValue;
  backgroundColor?: ColorValue;
  activatedBackgroundColor?: ColorValue;
  onClick?: () => void;
  onClose?: () => void;
}

export interface ArkChipGroupItem {
  label: string;
  allowClose?: boolean;
}

export interface ChipGroupProps extends ArkBaseProps {
  items: Array<string | ArkChipGroupItem>;
  selectedIndexes?: number[];
  multiple?: boolean;
  size?: 'normal' | 'small';
  itemSpace?: number;
  backgroundColor?: ColorValue;
  fontColor?: ColorValue;
  selectedFontColor?: ColorValue;
  selectedBackgroundColor?: ColorValue;
  onChange?: (indexes: number[]) => void;
}

export interface CounterProps extends ArkBaseProps {
  enableInc?: boolean;
  enableDec?: boolean;
  onInc?: () => void;
  onDec?: () => void;
  children?: ReactNode;
}

export interface RatingProps extends ArkBaseProps {
  rating: number;
  indicator?: boolean;
  stars?: number;
  stepSize?: number;
  onChange?: (rating: number) => void;
}

export interface TextPickerProps extends ArkBaseProps {
  range: string[] | string[][];
  selected?: number | number[];
  canLoop?: boolean;
  defaultPickerItemHeight?: number;
  onChange?: (value: string | string[], index: number | number[]) => void;
}

export interface DatePickerProps extends ArkBaseProps {
  start?: Date | number;
  end?: Date | number;
  selected?: Date | number;
  lunar?: boolean;
  onChange?: (date: Date) => void;
}

export interface TimePickerChangeEvent {
  hour: number;
  minute: number;
  second: number;
  date: Date;
}

export interface TimePickerProps extends ArkBaseProps {
  selected?: Date | number;
  format?: 'hourMinute' | 'hourMinuteSecond';
  useMilitaryTime?: boolean;
  loop?: boolean;
  onChange?: (event: TimePickerChangeEvent) => void;
}

export interface CalendarPickerProps extends ArkBaseProps {
  selected?: Date | number;
  hintRadius?: number;
  edgeAlign?: 'start' | 'center' | 'end';
  fontColor?: ColorValue;
  fontSize?: number;
  onChange?: (date: Date) => void;
}

// --- Phase 2: Dialogs, Popups & System Prompts ---

export interface ArkDialogButton {
  value: string;
  actionId?: string;
  fontColor?: ColorValue;
  backgroundColor?: ColorValue;
  onClick?: () => void;
}

export type ArkDialogAlignment = 'default' | 'top' | 'center' | 'bottom';

export interface PopupProps extends ArkBaseProps {
  isOpen: boolean;
  message?: string;
  content?: ReactNode;
  placement?:
    | 'bottom'
    | 'bottomLeft'
    | 'bottomRight'
    | 'top'
    | 'topLeft'
    | 'topRight'
    | 'left'
    | 'right';
  enableArrow?: boolean;
  popupColor?: ColorValue;
  mask?: boolean;
  autoCancel?: boolean;
  radius?: number;
  primaryButton?: ArkDialogButton;
  secondaryButton?: ArkDialogButton;
  onAction?: (actionId: string) => void;
  onStateChange?: (isVisible: boolean) => void;
  children?: ReactNode;
}

export interface AlertDialogProps extends ArkBaseProps {
  isPresented: boolean;
  title?: string;
  subtitle?: string;
  message: string;
  autoCancel?: boolean;
  alignment?: ArkDialogAlignment;
  confirmButton?: ArkDialogButton;
  primaryButton?: ArkDialogButton;
  secondaryButton?: ArkDialogButton;
  onAction?: (actionId: string) => void;
  onDismiss?: () => void;
}

export interface ArkActionSheetItem {
  id?: string;
  title: string;
  onSelect?: () => void;
}

export interface ActionSheetProps extends ArkBaseProps {
  isPresented: boolean;
  title?: string;
  subtitle?: string;
  message?: string;
  autoCancel?: boolean;
  alignment?: ArkDialogAlignment;
  confirmText?: string;
  sheets: ArkActionSheetItem[];
  onSelect?: (id: string) => void;
  onDismiss?: () => void;
}

export interface CustomDialogProps extends ArkBaseProps {
  isPresented: boolean;
  autoCancel?: boolean;
  alignment?: ArkDialogAlignment;
  cornerRadius?: number;
  backgroundColor?: ColorValue;
  width?: ArkLength;
  onDismiss?: () => void;
  content?: ReactNode;
  children?: ReactNode;
}

export interface ToastProps extends ArkBaseProps {
  trigger: number;
  message: string;
  duration?: number;
  bottom?: number;
  showMode?: 'default' | 'topMost';
  backgroundColor?: ColorValue;
  textColor?: ColorValue;
}

export interface ShowToastOptions {
  message: string;
  duration?: number;
  bottom?: number | string;
  showMode?: 'default' | 'topMost';
  backgroundColor?: ColorValue;
  textColor?: ColorValue;
  alignment?: 'top' | 'center' | 'bottom';
}
