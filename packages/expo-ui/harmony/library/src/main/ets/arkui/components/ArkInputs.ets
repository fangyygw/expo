import {
  ArkHostBridge,
  ArkLayoutPayload,
  ArkNode,
  ArkSelectionPayload,
  ArkSubmitPayload,
  parseFontWeight,
  parseTextAlign
} from '../ArkTypes';
import { ArkNodeModifier, extractArkAnimation, extractModifierId } from '../ArkModifiers';

function resolveInputType(value?: string): InputType {
  if (value === 'password') return InputType.Password;
  if (value === 'email') return InputType.Email;
  if (value === 'number') return InputType.Number;
  if (value === 'phoneNumber') return InputType.PhoneNumber;
  if (value === 'numberDecimal') return InputType.NUMBER_DECIMAL;
  if (value === 'url') return InputType.URL;
  return InputType.Normal;
}

function resolveEnterKeyType(value?: string): EnterKeyType {
  if (value === 'go') return EnterKeyType.Go;
  if (value === 'search') return EnterKeyType.Search;
  if (value === 'send') return EnterKeyType.Send;
  if (value === 'next') return EnterKeyType.Next;
  if (value === 'previous') return EnterKeyType.PREVIOUS;
  if (value === 'newLine') return EnterKeyType.NEW_LINE;
  return EnterKeyType.Done;
}

function resolveCancelButton(value?: string): CancelButtonOptions {
  if (value === 'always') {
    const opts: CancelButtonOptions = { style: CancelButtonStyle.CONSTANT };
    return opts;
  }
  if (value === 'never') {
    const opts: CancelButtonOptions = { style: CancelButtonStyle.INVISIBLE };
    return opts;
  }
  const opts: CancelButtonOptions = { style: CancelButtonStyle.INPUT };
  return opts;
}

@Component
export struct ArkTextInputNode {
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
    TextInput({
      text: this.localText,
      placeholder: this.node.props.placeholder !== undefined ? this.node.props.placeholder : '',
      controller: this.host.getTextInputController(this.node.id)
    })
      .id(extractModifierId(this.node.modifiers, this.host.defaultFocusId(this.node.id)))
      .type(resolveInputType(this.node.props.inputType))
      .enterKeyType(resolveEnterKeyType(this.node.props.enterKeyType))
      .maxLength(this.node.props.maxLength !== undefined ? this.node.props.maxLength : undefined)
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
      .showPasswordIcon(this.node.props.showPasswordIcon !== false)
      .showUnderline(this.node.props.showUnderline === true)
      .cancelButton(resolveCancelButton(this.node.props.cancelButton))
      .textAlign(parseTextAlign(this.node.props.textAlign))
      .selectAll(this.node.props.selectAllOnFocus === true)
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
      .onSubmit((enterKey: EnterKeyType, event: SubmitEvent) => {
        if (this.node.props.hasOnSubmit === true) {
          this.host.emit(this.node.id, 'onSubmit', new ArkSubmitPayload(enterKey, event.text));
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
        new ArkNodeModifier<TextInputAttribute>(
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
export struct ArkSearchNode {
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
    Search({
      value: this.localText,
      placeholder: this.node.props.placeholder !== undefined ? this.node.props.placeholder : '',
      controller: this.host.getSearchController(this.node.id)
    })
      .id(extractModifierId(this.node.modifiers, this.host.defaultFocusId(this.node.id)))
      .searchButton(this.node.props.searchButton !== undefined ? this.node.props.searchButton : '')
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
      .textFont({ size: this.node.props.fontSize !== undefined ? this.node.props.fontSize : 15 })
      .caretStyle({
        color: this.node.props.caretColor !== undefined ? this.node.props.caretColor : undefined
      })
      .cancelButton(resolveCancelButton(this.node.props.cancelButton))
      .enableKeyboardOnFocus(this.node.props.enableKeyboardOnFocus !== false)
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
      .onSubmit((value: string) => {
        if (this.node.props.hasOnSubmit === true) {
          this.host.emit(this.node.id, 'onSubmit', value);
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
      .attributeModifier(
        new ArkNodeModifier<SearchAttribute>(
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
