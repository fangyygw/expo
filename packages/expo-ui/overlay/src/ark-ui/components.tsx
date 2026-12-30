import { defineArkComponent } from './runtime';
import type {
  ActionSheetProps,
  AlertDialogProps,
  BadgeProps,
  BlankProps,
  ButtonProps,
  CalendarPickerProps,
  CheckboxGroupProps,
  CheckboxProps,
  ChipGroupProps,
  ChipProps,
  ColumnProps,
  CounterProps,
  CustomDialogProps,
  DataPanelProps,
  DatePickerProps,
  DividerProps,
  FlexProps,
  GaugeProps,
  GridItemProps,
  GridProps,
  ImageProps,
  ListItemGroupProps,
  ListItemProps,
  ListProps,
  LoadingProgressProps,
  MarqueeProps,
  MenuProps,
  PopupProps,
  ProgressProps,
  QRCodeProps,
  RNHostViewProps,
  RadioProps,
  RatingProps,
  RefreshProps,
  RowProps,
  ScrollProps,
  SearchProps,
  SegmentButtonProps,
  SelectProps,
  SheetProps,
  SliderProps,
  StackProps,
  SwiperProps,
  SymbolGlyphProps,
  TabContentProps,
  TabsProps,
  TextAreaProps,
  TextInputProps,
  TextPickerProps,
  TextProps,
  TimePickerProps,
  ToastProps,
  ToggleProps,
} from './types';

export const RNHostView = defineArkComponent<RNHostViewProps>('RNHostView');
export const Column = defineArkComponent<ColumnProps>('Column');
export const Row = defineArkComponent<RowProps>('Row');
export const Stack = defineArkComponent<StackProps>('Stack');
export const Scroll = defineArkComponent<ScrollProps>('Scroll');
export const Blank = defineArkComponent<BlankProps>('Blank');
export const Divider = defineArkComponent<DividerProps>('Divider');
export const List = defineArkComponent<ListProps>('List');
export const ListItem = defineArkComponent<ListItemProps>('ListItem');
export const ListItemGroup = defineArkComponent<ListItemGroupProps>('ListItemGroup');
export const Text = defineArkComponent<TextProps>('Text');
export const SymbolGlyph = defineArkComponent<SymbolGlyphProps>('SymbolGlyph');
export const Image = defineArkComponent<ImageProps>('Image');
export const Button = defineArkComponent<ButtonProps>('Button');
export const Toggle = defineArkComponent<ToggleProps>('Toggle');
export const Checkbox = defineArkComponent<CheckboxProps>('Checkbox');
export const Slider = defineArkComponent<SliderProps>('Slider');
export const SegmentButton = defineArkComponent<SegmentButtonProps>('SegmentButton');
export const Select = defineArkComponent<SelectProps>('Select');
export const TextInput = defineArkComponent<TextInputProps>('TextInput');
export const Search = defineArkComponent<SearchProps>('Search');
export const Progress = defineArkComponent<ProgressProps>('Progress');
export const LoadingProgress = defineArkComponent<LoadingProgressProps>('LoadingProgress');
export const Sheet = defineArkComponent<SheetProps>('Sheet');
export const Menu = defineArkComponent<MenuProps>('Menu');

// Phase 2: Advanced Containers & Navigation
export const Flex = defineArkComponent<FlexProps>('Flex');
export const Grid = defineArkComponent<GridProps>('Grid');
export const GridItem = defineArkComponent<GridItemProps>('GridItem');
export const Tabs = defineArkComponent<TabsProps>('Tabs');
export const TabContent = defineArkComponent<TabContentProps>('TabContent');
export const Swiper = defineArkComponent<SwiperProps>('Swiper');
export const Refresh = defineArkComponent<RefreshProps>('Refresh');

// Phase 2: Display & Data Visualization
export const Badge = defineArkComponent<BadgeProps>('Badge');
export const Marquee = defineArkComponent<MarqueeProps>('Marquee');
export const Gauge = defineArkComponent<GaugeProps>('Gauge');
export const DataPanel = defineArkComponent<DataPanelProps>('DataPanel');
export const QRCode = defineArkComponent<QRCodeProps>('QRCode');

// Phase 2: Forms & Pickers
export const TextArea = defineArkComponent<TextAreaProps>('TextArea');
export const Radio = defineArkComponent<RadioProps>('Radio');
export const CheckboxGroup = defineArkComponent<CheckboxGroupProps>('CheckboxGroup');
export const Chip = defineArkComponent<ChipProps>('Chip');
export const ChipGroup = defineArkComponent<ChipGroupProps>('ChipGroup');
export const Counter = defineArkComponent<CounterProps>('Counter');
export const Rating = defineArkComponent<RatingProps>('Rating');
export const TextPicker = defineArkComponent<TextPickerProps>('TextPicker');
export const DatePicker = defineArkComponent<DatePickerProps>('DatePicker');
export const TimePicker = defineArkComponent<TimePickerProps>('TimePicker');
export const CalendarPicker = defineArkComponent<CalendarPickerProps>('CalendarPicker');

// Phase 2: Dialogs, Popups & System Prompts
export const Popup = defineArkComponent<PopupProps>('Popup');
export const AlertDialog = defineArkComponent<AlertDialogProps>('AlertDialog');
export const ActionSheet = defineArkComponent<ActionSheetProps>('ActionSheet');
export const CustomDialog = defineArkComponent<CustomDialogProps>('CustomDialog');
export const Toast = defineArkComponent<ToastProps>('Toast');
