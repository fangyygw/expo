interface CardButton {
  label: string;
  target: string;
}

const storage = new LocalStorage();

@Entry(storage)
@Component
struct ExpoCard {
  @LocalStorageProp('title') private title: string = '';
  @LocalStorageProp('subtitle') private subtitle: string = '';
  @LocalStorageProp('textColor') private textColor: string = '';
  @LocalStorageProp('buttons') private buttons: CardButton[] = [];

  build() {
    Column({ space: 8 }) {
      Text(this.title)
        .fontSize(18)
        .fontWeight(FontWeight.Bold)
        .maxLines(2)
        .fontColor(this.textColor ? this.textColor : $r('sys.color.ohos_id_color_text_primary'))
      Text(this.subtitle)
        .fontSize(14)
        .maxLines(2)
        .fontColor(this.textColor ? this.textColor : $r('sys.color.ohos_id_color_text_primary'))
      Row({ space: 6 }) {
        ForEach(this.buttons, (item: CardButton, index: number) => {
          Button(item.label)
            .fontSize(12)
            .height(30)
            .onClick(() => {
              postCardAction(this, { action: 'message', params: { target: item.target } });
            })
        }, (item: CardButton, index: number) => `${index}_${item.target}_${item.label}`)
      }
    }
    .alignItems(HorizontalAlign.Start)
    .justifyContent(FlexAlign.Center)
    .padding(14)
    .width('100%')
    .height('100%')
    .backgroundColor($r('sys.color.ohos_id_color_background'))
  }
}
