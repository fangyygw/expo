import { common } from '@kit.AbilityKit';
import { metroURL, recentServers, rememberServer } from './DevLauncherModule';

@Component
export struct LauncherView {
  public open: (url: string) => void = () => {};
  @State private server: string = '127.0.0.1:8081';
  @State private history: string[] = [];
  @State private error: string = '';
  private context(): common.UIAbilityContext {
    return this.getUIContext().getHostContext() as common.UIAbilityContext;
  }
  aboutToAppear(): void {
    this.history = recentServers(this.context());
  }
  private connect(): void {
    try {
      const target = metroURL(this.server);
      rememberServer(this.context(), target.split('?')[0]).catch((e: Error) => console.warn(e.message));
      this.open(target);
    } catch (e) {
      this.error = (e as Error).message;
    }
  }
  build() {
    Column({ space: 16 }) {
      Text('Expo · 开发客户端').fontSize(25).fontWeight(FontWeight.Bold)
      Text('只连接受信任的 Metro 服务。可输入主机、端口及 .bundle 文件路径。').fontSize(14)
      TextInput({ text: this.server }).onChange((value: string) => { this.server = value; this.error = ''; })
      if (this.error) { Text(this.error).fontColor('#B72728') }
      Button('连接 Metro').width('100%').onClick(() => this.connect())
      Button('打开内置应用').width('100%').onClick(() => this.open('embedded'))
      if (this.history.length > 0) {
        Text('最近的项目').fontSize(16)
        ForEach(this.history, (server: string) => {
          Text(server).fontSize(14).maxLines(2).onClick(() => { this.server = server; })
        }, (server: string) => server)
      }
    }.padding(24).justifyContent(FlexAlign.Center).width('100%').height('100%')
  }
}
