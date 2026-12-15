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
  @LocalStorageProp('buttons') private buttons: CardButton[] = [];

  build() {
    Column({ space: 8 }) {
      Text(this.title).fontSize(18).fontWeight(FontWeight.Bold).maxLines(2)
      Text(this.subtitle).fontSize(14).maxLines(2)
      Row({ space: 6 }) {
        ForEach(this.buttons, (item: CardButton) => {
          Button(item.label)
            .fontSize(12)
            .height(30)
            .onClick(() => {
              postCardAction(this, { action: 'message', params: { target: item.target } });
            })
        }, (item: CardButton) => item.target)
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
