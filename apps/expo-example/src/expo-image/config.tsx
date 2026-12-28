export type Item = {
  id: string;
  title: string;
  desc: string;
};

export type Group = {
  id: string;
  title: string;
  data: Item[];
};

export const expoImageSections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 图片源加载（9）',
    data: [
      { id: 'F-01-001', title: '本地静态资源', desc: '通过 require() / number 加载内置 PNG 资源' },
      { id: 'F-01-002', title: '远程网络图片', desc: '加载 http / https 远程图片地址' },
      { id: 'F-01-003', title: '请求头与缓存键', desc: '配置 source.headers 请求头与 source.cacheKey 自定义缓存键' },
      { id: 'F-01-004', title: '多源数组选图', desc: '传入 ImageSource[] / string[] 按容器尺寸自动选择图片源' },
      { id: 'F-01-005', title: 'Data URI 图片', desc: '加载 data:image/png;base64 内联数据图片' },
      { id: 'F-01-006', title: '本地沙箱文件', desc: '加载 file:// 沙箱 URI 与 / 开头的绝对路径文件' },
      { id: 'F-01-007', title: '动画图片源', desc: '加载 GIF 动图并校验 isAnimated 元数据' },
      { id: 'F-01-008', title: '哈希图片源', desc: '使用 source.blurhash / source.thumbhash 直接作为图片源' },
      { id: 'F-01-009', title: '空源与异常边界', desc: '验证 source={null}、损坏数据、sf: 符号与非法协议错误处理' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 占位图与兼容属性（4）',
    data: [
      { id: 'F-02-001', title: '多类型占位图', desc: 'placeholder 支持 BlurHash、ThumbHash、本地资源与数组源' },
      { id: 'F-02-002', title: '占位图适配模式', desc: 'placeholderContentFit 切换 cover / contain / fill / none / scale-down' },
      { id: 'F-02-003', title: 'RN 兼容占位', desc: '验证废弃属性 defaultSource 与 loadingIndicatorSource 兜底行为' },
      { id: 'F-02-004', title: 'RN 兼容缩放与淡入', desc: '验证废弃属性 resizeMode / fadeDuration 及与标准属性的优先级' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 布局、视觉与解码（7）',
    data: [
      { id: 'F-03-001', title: 'contentFit 适配', desc: '切换 cover / contain / fill / none / scale-down 五种缩放模式' },
      { id: 'F-03-002', title: '字符串定位', desc: 'contentPosition 字符串简写（center / top / bottom / top left / bottom right 等）' },
      { id: 'F-03-003', title: '对象坐标定位', desc: 'contentPosition 对象形式，支持逻辑像素偏移与百分比' },
      { id: 'F-03-004', title: '高斯模糊', desc: '动态调节 blurRadius 模糊半径（0 为关闭）' },
      { id: 'F-03-005', title: '模板着色', desc: '设置与清除 tintColor，对不透明像素进行着色' },
      { id: 'F-03-006', title: '圆角与边框', desc: 'style 的 borderRadius、各角圆角裁剪、borderColor 与 backgroundColor' },
      { id: 'F-03-007', title: '解码优化', desc: '验证 allowDownscaling 下采样与 decodeFormat（argb / rgb）解码格式' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 过渡、复用与优先级（4）',
    data: [
      { id: 'F-04-001', title: '数字时长过渡', desc: 'transition 传入毫秒数值实现 cross-dissolve 淡入淡出' },
      { id: 'F-04-002', title: '对象配置过渡', desc: 'ImageTransition 配置 duration、timing、effect 及置 null 关闭' },
      { id: 'F-04-003', title: '列表复用防残影', desc: 'recyclingKey 变更时先重置视图/占位图，避免复用残留旧图' },
      { id: 'F-04-004', title: '下载优先级', desc: '远程图片并发加载 priority（low / normal / high / null）' },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 生命周期与事件（2）',
    data: [
      { id: 'F-05-001', title: '成功加载事件链', desc: '观测 onLoadStart → onProgress → onLoad → onDisplay → onLoadEnd' },
      { id: 'F-05-002', title: '失败加载事件链', desc: '观测 onLoadStart → onError → onLoadEnd 回调顺序与错误信息' },
    ],
  },
  {
    id: 'F-06',
    title: 'F-06 动图与实例方法（3）',
    data: [
      { id: 'F-06-001', title: '动图播放控制', desc: 'autoplay 自动播放开关及 ref.startAnimating / stopAnimating 启停' },
      { id: 'F-06-002', title: '资源锁与重载', desc: 'ref.lockResourceAsync、unlockResourceAsync 锁定与 reloadAsync 强制重载' },
      { id: 'F-06-003', title: '动画引用获取', desc: '调用 ref.getAnimatableRef() 获取可供动画库使用的组件引用' },
    ],
  },
  {
    id: 'F-07',
    title: 'F-07 背景图片容器（2）',
    data: [
      { id: 'F-07-001', title: '容器与子节点叠加', desc: 'ImageBackground 的容器 style 与 children 上层内容渲染' },
      { id: 'F-07-002', title: '背景图样式透传', desc: 'ImageBackground 的 imageStyle（圆角/透明度）与 contentFit / blurRadius 透传' },
    ],
  },
  {
    id: 'F-08',
    title: 'F-08 useImage 与 ImageRef（4）',
    data: [
      { id: 'F-08-001', title: 'useImage 与元数据', desc: 'useImage 基础加载并读取 ImageRef（width / height / scale / mediaType / isAnimated / nativeRefType）' },
      { id: 'F-08-002', title: '缩放着色与依赖重载', desc: 'useImage 选项 maxWidth / maxHeight / tintColor 与 dependencies 重载' },
      { id: 'F-08-003', title: '失败回调与重试', desc: 'useImage 的 onError(error, retry) 错误捕获与重试函数调用' },
      { id: 'F-08-004', title: 'loadAsync 与释放', desc: 'Image.loadAsync 静态加载、清缓存后活动引用保活与 release() 手动释放' },
    ],
  },
  {
    id: 'F-09',
    title: 'F-09 缓存与预取管理（6）',
    data: [
      { id: 'F-09-001', title: 'cachePolicy 策略', desc: '验证 none / disk / memory / memory-disk 四种策略及 onLoad.cacheType' },
      { id: 'F-09-002', title: 'prefetch 预取', desc: 'Image.prefetch 单图/多图预取，覆盖 cachePolicy 字符串与 ImagePrefetchOptions 重载' },
      { id: 'F-09-003', title: '缓存路径查询', desc: 'Image.getCachePathAsync 查询磁盘缓存文件路径与未命中返回 null' },
      { id: 'F-09-004', title: '缓存读写往返', desc: 'Image.writeToCacheAsync 写入（ImageRef / 本地 URI）与 readFromCacheAsync 读取' },
      { id: 'F-09-005', title: '清理内存与磁盘缓存', desc: '调用 Image.clearMemoryCache 与 Image.clearDiskCache 验证清理结果' },
      { id: 'F-09-006', title: '缓存上限配置', desc: 'Image.configureCache（maxDiskSize / maxMemoryCost / maxMemoryCount）与非法负数校验' },
    ],
  },
  {
    id: 'F-10',
    title: 'F-10 哈希编解码（2）',
    data: [
      { id: 'F-10-001', title: '生成 BlurHash', desc: 'Image.generateBlurhashAsync（ImageRef / URI、元组与对象分量、非法分量边界）' },
      { id: 'F-10-002', title: '生成 ThumbHash', desc: 'Image.generateThumbhashAsync（ImageRef / URI 及超 100px 大图自动缩小编码）' },
    ],
  },
  {
    id: 'F-11',
    title: 'F-11 无障碍与跨平台属性（2）',
    data: [
      { id: 'F-11-001', title: '无障碍与焦点', desc: 'accessible、accessibilityLabel、alt（优先级）与 focusable' },
      { id: 'F-11-002', title: 'Web / iOS 专属属性', desc: 'loading、responsivePolicy、draggable、enableLiveTextInteraction、enforceEarlyResizing、preferHighDynamicRange、useAppleWebpCodec、sfEffect 零崩溃兼容' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 自动验证',
    data: [
      { id: 'F-12-001', title: '图片解码和释放', desc: '本地 PNG 解码后宽 160、高 96，并释放本地图片引用。' },
    ],
  },
];
