import {
  Chip,
  ChipGroup,
  ChipGroupItemOptions,
  ChipGroupSpaceOptions,
  ChipItemStyle,
  ChipOptions,
  ChipSize
} from '@kit.ArkUI';
import {
  ArkCheckboxGroupPayload,
  ArkChipItemSpec,
  ArkHostBridge,
  ArkLayoutPayload,
  ArkNode,
  ArkSelectionPayload,
  ArkSubmitPayload,
  parseFontWeight,
  parseTextAlign
} from '../ArkTypes';
import {
  ArkNodeModifier,
  extractArkAnimation,
  extractModifierId,
  hasModifier
} from '../ArkModifiers';

function resolveAreaEnterKey(value?: string): EnterKeyType {
  if (value === 'go') return EnterKeyType.Go;
  if (value === 'search') return EnterKeyType.Search;
  if (value === 'send') return EnterKeyType.Send;
  if (value === 'next') return EnterKeyType.Next;
  if (value === 'done') return EnterKeyType.Done;
  if (value === 'previous') return EnterKeyType.PREVIOUS;
  return EnterKeyType.NEW_LINE;
}

function resolveSelectStatusName(status: SelectStatus): string {
  if (status === SelectStatus.All) return 'all';
  if (status === SelectStatus.Part) return 'part';
  return 'none';
}

@Component
export struct ArkTextAreaNode {
  @Prop @Watch('syncText') node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;
  @State private localText: string = '';
  private lastPropText: string | undefined = undefined;
  private initialized: boolean = false;

  aboutToAppear(): void {
    this.initialized = true;
    if (this.node.props.text !== undefined) {
      this.localText = this.node.props.text;
      this.lastPropText = this.node.props.text;
    } else {
      this.localText = '';
      this.lastPropText = undefined;
    }
  }

  private syncText(): void {
    if (!this.initialized) {
      return;
    }
    const nextProp = this.node.props.text;
    if (nextProp !== undefined && nextProp !== this.lastPropText) {
      this.lastPropText = nextProp;
      if (this.localText !== nextProp) {
        this.localText = nextProp;
      }
    }
  }

  build() {
    TextArea({
      text: this.localText,
      placeholder: this.node.props.placeholder !== undefined ? this.node.props.placeholder : '',
      controller: this.host.getTextAreaController(this.node.id)
    })
      .id(extractModifierId(this.node.modifiers, this.host.defaultFocusId(this.node.id)))
      .enterKeyType(resolveAreaEnterKey(this.node.props.enterKeyType))
      .maxLength(this.node.props.maxLength !== undefined ? this.node.props.maxLength : undefined)
      .maxLines(this.node.props.maxLines !== undefined ? this.node.props.maxLines : undefined)
      .showCounter(this.node.props.showCounter === true)
      .placeholderColor(
        this.node.props.placeholderColor !== undefined
          ? this.node.props.placeholderColor
          : undefined
      )
      .fontColor(
        this.node.props.fontColor !== undefined
          ? this.node.props.fontColor
          : (this.isDark ? '#f5f5f7' : '#182431')
      )
      .fontSize(this.node.props.fontSize !== undefined ? this.node.props.fontSize : 15)
      .fontWeight(parseFontWeight(this.node.props.fontWeight, this.node.props.fontWeightNum))
      .fontFamily(this.node.props.fontFamily !== undefined ? this.node.props.fontFamily : undefined)
      .lineHeight(this.node.props.lineHeight !== undefined ? this.node.props.lineHeight : undefined)
      .letterSpacing(
        this.node.props.letterSpacing !== undefined ? this.node.props.letterSpacing : undefined
      )
      .caretColor(this.node.props.caretColor !== undefined ? this.node.props.caretColor : undefined)
      .textAlign(parseTextAlign(this.node.props.textAlign))
      .defaultFocus(this.node.props.defaultFocus === true)
      .onWillInsert((_info: InsertValue): boolean => {
        return this.node.props.readOnly !== true;
      })
      .onWillDelete((_info: DeleteValue): boolean => {
        return this.node.props.readOnly !== true;
      })
      .onChange((value: string) => {
        if (value === this.localText) {
          return;
        }
        this.localText = value;
        if (this.node.props.text !== undefined) {
          this.lastPropText = value;
        }
        if (this.node.props.hasOnChange === true) {
          this.host.emit(this.node.id, 'onChange', value);
        }
      })
      .onTextSelectionChange((selectionStart: number, selectionEnd: number) => {
        if (this.node.props.hasOnSelectionChange === true) {
          this.host.emit(
            this.node.id,
            'onSelectionChange',
            new ArkSelectionPayload(selectionStart, selectionEnd)
          );
        }
      })
      .onSubmit((enterKey: EnterKeyType) => {
        if (this.node.props.hasOnSubmit === true) {
          this.host.emit(
            this.node.id,
            'onSubmit',
            new ArkSubmitPayload(enterKey, this.localText)
          );
        }
      })
      .onFocus(() => {
        this.host.setFocused(this.node.id, true);
        this.host.emit(this.node.id, 'onFocus', true);
      })
      .onBlur(() => {
        this.host.setFocused(this.node.id, false);
        this.host.emit(this.node.id, 'onBlur', true);
      })
      .onEditChange((isEditing: boolean) => {
        if (this.node.props.hasOnEditChange === true) {
          this.host.emit(this.node.id, 'onEditChange', isEditing);
        }
      })
      .onAreaChange((_oldArea: Area, newArea: Area) => {
        if (this.node.props.hasOnAreaChange === true) {
          const w = typeof newArea.width === 'number' ? newArea.width : 0;
          const h = typeof newArea.height === 'number' ? newArea.height : 0;
          this.host.emit(this.node.id, 'onAreaChange', new ArkLayoutPayload(w, h));
        }
      })
      .attributeModifier(
        new ArkNodeModifier<TextAreaAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          false,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkRadioNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  private buildRadioStyle(): RadioStyle | undefined {
    if (
      this.node.props.checkedBackgroundColor === undefined &&
      this.node.props.uncheckedBorderColor === undefined &&
      this.node.props.indicatorColor === undefined
    ) {
      return undefined;
    }
    const style: RadioStyle = {};
    if (this.node.props.checkedBackgroundColor !== undefined) {
      style.checkedBackgroundColor = this.node.props.checkedBackgroundColor;
    }
    if (this.node.props.uncheckedBorderColor !== undefined) {
      style.uncheckedBorderColor = this.node.props.uncheckedBorderColor;
    }
    if (this.node.props.indicatorColor !== undefined) {
      style.indicatorColor = this.node.props.indicatorColor;
    }
    return style;
  }

  private radioKey(): string {
    return (
      (this.node.props.indicatorType === 'tick' ? 'tick' : 'dot') +
      ':' +
      (this.node.props.radioValue !== undefined ? this.node.props.radioValue : '') +
      ':' +
      (this.node.props.group !== undefined ? this.node.props.group : 'default')
    );
  }

  build() {
    Row() {
      ForEach([this.radioKey()], (_k: string) => {
        Radio({
          value: this.node.props.radioValue !== undefined ? this.node.props.radioValue : '',
          group: this.node.props.group !== undefined ? this.node.props.group : 'default',
          indicatorType:
            this.node.props.indicatorType === 'tick'
              ? RadioIndicatorType.TICK
              : RadioIndicatorType.DOT
        })
          .checked(this.node.props.checked === true)
          .radioStyle(this.buildRadioStyle())
          .onChange((isChecked: boolean) => {
            if (this.node.props.hasOnChange === true && isChecked !== (this.node.props.checked === true)) {
              this.host.emit(this.node.id, 'onChange', isChecked);
            }
          })
          .attributeModifier(
            new ArkNodeModifier<RadioAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              false,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
      }, (k: string) => k)
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
export struct ArkCheckboxGroupNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  private handleGroupChange(event: CheckboxGroupResult): void {
    if (this.node.props.hasOnChange === true) {
      this.host.emit(
        this.node.id,
        'onChange',
        new ArkCheckboxGroupPayload(event.name, resolveSelectStatusName(event.status))
      );
    }
  }

  build() {
    if (this.node.props.selectAll !== undefined) {
      CheckboxGroup({
        group: this.node.props.group !== undefined ? this.node.props.group : 'default'
      })
        .selectAll(this.node.props.selectAll)
        .selectedColor(
          this.node.props.selectedColor !== undefined ? this.node.props.selectedColor : undefined
        )
        .unselectedColor(
          this.node.props.unselectedColor !== undefined
            ? this.node.props.unselectedColor
            : undefined
        )
        .checkboxShape(
          this.node.props.shape === 'roundedSquare'
            ? CheckBoxShape.ROUNDED_SQUARE
            : CheckBoxShape.CIRCLE
        )
        .onChange((event: CheckboxGroupResult) => {
          this.handleGroupChange(event);
        })
        .attributeModifier(
          new ArkNodeModifier<CheckboxGroupAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            false,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    } else {
      CheckboxGroup({
        group: this.node.props.group !== undefined ? this.node.props.group : 'default'
      })
        .selectedColor(
          this.node.props.selectedColor !== undefined ? this.node.props.selectedColor : undefined
        )
        .unselectedColor(
          this.node.props.unselectedColor !== undefined
            ? this.node.props.unselectedColor
            : undefined
        )
        .checkboxShape(
          this.node.props.shape === 'roundedSquare'
            ? CheckBoxShape.ROUNDED_SQUARE
            : CheckBoxShape.CIRCLE
        )
        .onChange((event: CheckboxGroupResult) => {
          this.handleGroupChange(event);
        })
        .attributeModifier(
          new ArkNodeModifier<CheckboxGroupAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            false,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    }
  }
}

@Component
export struct ArkChipNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  private chipKey(): string {
    return (
      (this.node.props.chipSize === 'small' ? 's' : 'n') +
      '|' +
      String(this.node.props.disabled === true) +
      '|' +
      String(this.node.props.activated === true) +
      '|' +
      String(this.node.props.allowClose === true) +
      '|' +
      (this.node.props.label ?? '') +
      '|' +
      (this.node.props.fontColor ?? '') +
      '|' +
      (this.node.props.activatedFontColor ?? '') +
      '|' +
      (this.node.props.backgroundColor ?? '') +
      '|' +
      (this.node.props.activatedBackgroundColor ?? '')
    );
  }

  private buildChipOptions(): ChipOptions {
    const opts: ChipOptions = {
      size: this.node.props.chipSize === 'small' ? ChipSize.SMALL : ChipSize.NORMAL,
      enabled: this.node.props.disabled !== true,
      activated: this.node.props.activated === true,
      allowClose: this.node.props.allowClose === true,
      label: {
        text: this.node.props.label !== undefined ? this.node.props.label : '',
        fontColor: this.node.props.fontColor,
        activatedFontColor: this.node.props.activatedFontColor
      },
      backgroundColor: this.node.props.backgroundColor,
      activatedBackgroundColor: this.node.props.activatedBackgroundColor,
      onClicked: () => {
        if (this.node.props.hasOnClick === true) {
          this.host.emit(this.node.id, 'onClick', true);
        }
        if (hasModifier(this.node.modifiers, 'onClick')) {
          this.host.emit(this.node.id, 'modifier:onClick', true);
        }
      },
      onClose: () => {
        if (this.node.props.hasOnClose === true) {
          this.host.emit(this.node.id, 'onClose', true);
        }
      }
    };
    return opts;
  }

  build() {
    Row() {
      ForEach([this.chipKey()], (_k: string) => {
        Chip(this.buildChipOptions())
      }, (k: string) => k)
    }
    .attributeModifier(
      new ArkNodeModifier<RowAttribute>(
        this.node.modifiers,
        this.node.id,
        this.host.emit,
        false,
        true,
        this.isRtl
      )
    )
    .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkChipGroupNode {
  @Prop @Watch('syncIndexes') node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;
  @State private localIndexes: number[] = [];

  aboutToAppear(): void {
    this.syncIndexes();
  }

  private syncIndexes(): void {
    if (this.node.props.selectedIndexes !== undefined) {
      this.localIndexes = this.node.props.selectedIndexes;
    }
  }

  private buildItems(): ChipGroupItemOptions[] {
    const raw: ArkChipItemSpec[] =
      this.node.props.chipItems !== undefined ? this.node.props.chipItems : [];
    const items: ChipGroupItemOptions[] = [];
    for (let i = 0; i < raw.length; i++) {
      const entry = raw[i];
      const item: ChipGroupItemOptions = {
        label: { text: entry.label },
        allowClose: entry.allowClose === true
      };
      items.push(item);
    }
    return items;
  }

  private buildItemStyle(): ChipItemStyle {
    const style: ChipItemStyle = {
      size: this.node.props.chipSize === 'small' ? ChipSize.SMALL : ChipSize.NORMAL
    };
    if (this.node.props.backgroundColor !== undefined) {
      style.backgroundColor = this.node.props.backgroundColor;
    }
    if (this.node.props.fontColor !== undefined) {
      style.fontColor = this.node.props.fontColor;
    }
    if (this.node.props.selectedFontColor !== undefined) {
      style.selectedFontColor = this.node.props.selectedFontColor;
    }
    if (this.node.props.selectedBackgroundColor !== undefined) {
      style.selectedBackgroundColor = this.node.props.selectedBackgroundColor;
    }
    return style;
  }

  private buildSpace(): ChipGroupSpaceOptions {
    const space: ChipGroupSpaceOptions = {
      itemSpace: this.node.props.itemSpaceNum !== undefined ? this.node.props.itemSpaceNum : 8,
      startSpace: 4,
      endSpace: 4
    };
    return space;
  }

  build() {
    Column() {
      ChipGroup({
        items: this.buildItems(),
        itemStyle: this.buildItemStyle(),
        selectedIndexes:
          this.node.props.selectedIndexes !== undefined
            ? this.node.props.selectedIndexes
            : this.localIndexes,
        multiple: this.node.props.multiple === true,
        chipGroupSpace: this.buildSpace(),
        onChange: (indexes: number[]) => {
          if (this.node.props.selectedIndexes === undefined) {
            this.localIndexes = indexes;
          }
          if (this.node.props.hasOnChange === true) {
            this.host.emit(this.node.id, 'onChange', indexes);
          }
        }
      })
    }
    .width('100%')
    .attributeModifier(
      new ArkNodeModifier<ColumnAttribute>(
        this.node.modifiers,
        this.node.id,
        this.host.emit,
        false,
        true,
        this.isRtl
      )
    )
    .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkRatingNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Rating({
      rating: this.node.props.rating !== undefined ? this.node.props.rating : 0,
      indicator: this.node.props.isIndicator === true
    })
      .stars(this.node.props.stars !== undefined && this.node.props.stars > 0 ? this.node.props.stars : 5)
      .stepSize(
        this.node.props.stepSize !== undefined && this.node.props.stepSize > 0
          ? this.node.props.stepSize
          : 0.5
      )
      .onChange((value: number) => {
        if (this.node.props.hasOnChange === true) {
          this.host.emit(this.node.id, 'onChange', value);
        }
      })
      .attributeModifier(
        new ArkNodeModifier<RatingAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          false,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}
