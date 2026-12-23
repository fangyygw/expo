import { common } from '@kit.AbilityKit';
import { metroURL, recentServers, rememberServer } from './DevLauncherModule';

function serverOrigin(url: string): string {
  const match = new RegExp('^(https?://[^/?#]+)').exec(url.trim());
  if (match && match[1]) {
    return match[1];
  }
  return url.trim();
}

@Component
export struct LauncherView {
  public defaultUrl: string = '';
  public open: (url: string) => void = () => {};
  @State private server: string = 'http://127.0.0.1:8081';
  @State private history: string[] = [];
  @State private error: string = '';
  @State private hasEmbeddedBundle: boolean = false;

  private context(): common.UIAbilityContext {
    return this.getUIContext().getHostContext() as common.UIAbilityContext;
  }

  aboutToAppear(): void {
    const ctx = this.context();
    try {
      const files = ctx.resourceManager.getRawFileListSync('');
      this.hasEmbeddedBundle = files.includes('index.js');
    } catch (_error) {
      this.hasEmbeddedBundle = false;
    }

    if (this.defaultUrl.length > 0) {
      const origin = serverOrigin(this.defaultUrl);
      this.server = origin;
      const base = this.defaultUrl.split('?')[0];
      rememberServer(ctx, base).then(() => {
        this.history = recentServers(ctx);
      }).catch((e: Error) => console.warn(e.message));
      this.history = recentServers(ctx);
      return;
    }

    this.history = recentServers(ctx);
    if (this.history.length > 0) {
      this.server = serverOrigin(this.history[0]);
    }
  }

  private connect(rawInput?: string): void {
    const value = rawInput !== undefined ? rawInput : this.server;
    try {
      const target = metroURL(value);
      this.error = '';
      this.server = serverOrigin(target);
      rememberServer(this.context(), target.split('?')[0]).catch((e: Error) => console.warn(e.message));
      this.open(target);
    } catch (e) {
      this.error = (e as Error).message;
    }
  }

  private openEmbedded(): void {
    if (!this.hasEmbeddedBundle) {
      this.error = '当前为 Metro 调试包，未内置离线 bundle，请连接上方 Metro 服务';
      return;
    }
    this.error = '';
    this.open('embedded');
  }

  build() {
    Column() {
      Scroll() {
        Column({ space: 20 }) {
          Column({ space: 6 }) {
            Row({ space: 10 }) {
              Stack({ alignContent: Alignment.Center }) {
                SymbolGlyph($r('sys.symbol.wrench_and_screwdriver'))
                  .fontSize(20)
                  .fontColor([Color.White])
              }
              .width(38)
              .height(38)
              .borderRadius(10)
              .backgroundColor('#007AFF')

              Column({ space: 2 }) {
                Text('Expo Development Client')
                  .fontSize(20)
                  .fontWeight(FontWeight.Bold)
                  .fontColor('#1C1C1E')
                Text('Connect to a local Metro bundler')
                  .fontSize(13)
                  .fontColor('#6E6E73')
              }
              .alignItems(HorizontalAlign.Start)
            }
          }
          .width('100%')
          .alignItems(HorizontalAlign.Start)
          .padding({ top: 16 })

          Column({ space: 8 }) {
            Text('DEVELOPMENT SERVERS')
              .fontSize(12)
              .fontWeight(FontWeight.Medium)
              .fontColor('#6E6E73')
              .width('100%')
              .padding({ left: 4 })

            Column({ space: 12 }) {
              Text('输入 Metro 服务器地址（如 http://127.0.0.1:8082），只连接受信任的开发服务。')
                .fontSize(13)
                .fontColor('#6E6E73')
                .width('100%')

              TextInput({ text: this.server, placeholder: 'http://127.0.0.1:8081' })
                .height(44)
                .borderRadius(10)
                .backgroundColor('#F2F2F7')
                .fontColor('#1C1C1E')
                .onChange((value: string) => {
                  this.server = value;
                  this.error = '';
                })

              if (this.error.length > 0) {
                Text(this.error)
                  .fontSize(13)
                  .fontColor('#B72728')
                  .width('100%')
              }

              Button('Connect')
                .width('100%')
                .height(44)
                .borderRadius(12)
                .backgroundColor('#007AFF')
                .fontColor(Color.White)
                .fontWeight(FontWeight.Medium)
                .onClick(() => this.connect())

              Button(this.hasEmbeddedBundle ? 'Open embedded bundle' : 'Open embedded bundle（未内置）')
                .width('100%')
                .height(42)
                .borderRadius(12)
                .backgroundColor('#F2F2F7')
                .fontColor(this.hasEmbeddedBundle ? '#1C1C1E' : '#8E8E93')
                .onClick(() => this.openEmbedded())
            }
            .width('100%')
            .padding(16)
            .backgroundColor(Color.White)
            .borderRadius(16)
          }
          .width('100%')

          if (this.history.length > 0) {
            Column({ space: 8 }) {
              Text('RECENTLY OPENED')
                .fontSize(12)
                .fontWeight(FontWeight.Medium)
                .fontColor('#6E6E73')
                .width('100%')
                .padding({ left: 4 })

              Column() {
                ForEach(this.history, (server: string, index: number) => {
                  Column() {
                    if (index > 0) {
                      Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 16 })
                    }
                    Row({ space: 10 }) {
                      SymbolGlyph($r('sys.symbol.code'))
                        .fontSize(18)
                        .fontColor(['#007AFF'])
                      Column({ space: 2 }) {
                        Text(serverOrigin(server))
                          .fontSize(15)
                          .fontWeight(FontWeight.Medium)
                          .fontColor('#1C1C1E')
                          .maxLines(1)
                        Text(server)
                          .fontSize(12)
                          .fontColor('#8E8E93')
                          .maxLines(1)
                          .textOverflow({ overflow: TextOverflow.Ellipsis })
                      }
                      .layoutWeight(1)
                      .alignItems(HorizontalAlign.Start)

                      SymbolGlyph($r('sys.symbol.chevron_right'))
                        .fontSize(14)
                        .fontColor(['#C7C7CC'])
                    }
                    .width('100%')
                    .padding({ left: 16, right: 16, top: 12, bottom: 12 })
                    .onClick(() => {
                      this.connect(server);
                    })
                  }
                }, (server: string) => server)
              }
              .width('100%')
              .backgroundColor(Color.White)
              .borderRadius(16)
            }
            .width('100%')
          }
        }
        .padding({ left: 16, right: 16, top: 36, bottom: 32 })
        .width('100%')
      }
      .width('100%')
      .height('100%')
      .align(Alignment.Top)
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#F2F2F7')
  }
}
