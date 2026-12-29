export type MapsCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type MapsSection = {
  id: string;
  title: string;
  data: MapsCaseSpec[];
};

export const mapsCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块导出与命名空间核对',
    desc: '验证 ExpoMaps 原生模块、权限接口以及 HarmonyMaps / GoogleMaps / AppleMaps 命名空间完整导出。',
    action: '检查模块导出',
    expected:
      'ExpoMaps 原生模块已注册且暴露 getPermissionsAsync / requestPermissionsAsync；JS 导出 GoogleMaps、AppleMaps、HarmonyMaps（含 View/MapType/MapColorScheme）及 useLocationPermissions。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '定位权限查询与请求',
    desc: '验证 getPermissionsAsync、requestPermissionsAsync 及 useLocationPermissions Hook 状态同步。',
    action: '查询定位权限',
    steps:
      '1. 点击「查询定位权限」校验返回结构（status / granted / expires / canAskAgain）。\n2. 点击「请求定位权限」在真机弹窗中选择允许或拒绝，观察 Hook 与返回值同步更新。',
    expected:
      'getPermissionsAsync 无弹窗返回合法 PermissionResponse；requestPermissionsAsync 触发系统定位权限弹窗并返回最新授权状态，Hook 同步刷新。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: 'AppleMaps 与 StreetView 降级边界',
    desc: '验证 AppleMaps.View 与 GoogleMaps.StreetView 在非支持平台上的降级行为（Android / HarmonyOS 渲染 null 且 ref 为安全 no-op）。',
    action: '验证降级组件与 Ref',
    steps:
      '1. 观察下方 AppleMaps.View 与 GoogleMaps.StreetView 渲染区域保持空白无异常。\n2. 点击「验证降级组件与 Ref」，验证 AppleMaps.View ref 命令调用不会抛错。',
    expected:
      'AppleMaps.View（非 iOS）与 GoogleMaps.StreetView（非 Android）安全渲染为 null，调用 ref 方法不抛出异常。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '地图初始化、类型、配色与内边距',
    desc: '验证 HarmonyMaps.View 初始化事件，切换五种 mapType、三种 colorScheme 及 contentPadding。',
    action: '记录地图状态',
    precondition:
      '需在安装 Petal Maps 引擎的 HarmonyOS 真机运行；底图瓦片与 onMapLoaded 需工程在 AGC 开通 Map Kit 并配置 client_id。',
    steps:
      '1. 等待地图触发 onMapReady 及首帧 onCameraMove（已配 client_id 时同时触发 onMapLoaded）。\n2. 依次切换 mapType（STANDARD/NONE/TERRAIN/SATELLITE/HYBRID）、colorScheme（LIGHT/DARK/FOLLOW_SYSTEM）与 contentPadding。\n3. 点击「记录地图状态」核对结果。',
    expected:
      '触发 onMapReady 与初始 onCameraMove；运行期切换地图类型、深浅色与内边距实时生效且无报错（未配置 client_id 时容器/事件仍正常，底图瓦片空白属预期）。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '相机控制、动画与缩放范围限制',
    desc: '验证受控 camera prop、ref.setCameraPosition(animated/瞬时) 与 min/maxZoomPreference 限制。',
    action: '记录当前相机',
    precondition: '需在支持 HMS Map Kit 的 HarmonyOS 真机运行。',
    steps:
      '1. 分别点击「动画飞往上海」「瞬时切回北京」「受控 camera 到深圳」观察相机移动及 onCameraMove / onCameraIdle 回调。\n2. 点击「限制缩放 10–14」后尝试设置 zoom=18 或 zoom=5，确认缩放级别被夹在 [10, 14]；再点击「恢复默认缩放 2–20」。',
    expected:
      '受控 camera 与 setCameraPosition 准确移动视野并触发 onCameraMove / onCameraIdle；开启缩放限制后超出范围的 zoom 会被夹回 [minZoom, maxZoom]。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: 'UI 控件、手势、图层与用户定位点',
    desc: '验证 uiSettings 控件与手势开关、properties 图层开关及 userLocation 注入坐标与相机跟随。',
    action: '记录当前配置',
    precondition:
      '需在支持 HMS Map Kit 的 HarmonyOS 真机运行；室内图需 API 19+ 且在 zoom ≥ 17 的支持室内图建筑区域可见。',
    steps:
      '1. 切换指北针、比例尺、缩放按钮、我的位置按钮及四项手势开关，在地图上拖拽/双指缩放验证手势启停。\n2. 切换路况/3D 楼块，再点击「室内图：关→开」（自动飞往南京宜悦城示例建筑并放大至 zoom=18），点击地图左下角「室内」入口查看 2F/1F/B1/B2 室内楼层平面图与楼层切换控件，关闭「室内图」确认控件隐藏。\n3. 点击「回到北京(zoom=14)」，再依次点击「注入定位点」「移动定位点并跟随」「关闭定位点」观察蓝点显示与移除。',
    expected:
      '手势开关即时生效，关闭拖动/缩放后对应手势被禁止；开启室内图并定位到 zoom=18 示例商场后显示左下角室内入口与楼层平面图/楼层切换控件，关闭后消失；注入 userLocation 显示定位蓝点，开启跟随相机跟随移动，清除 userLocation 后定位层关闭。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'Marker 增删改、自定义图标与 selectMarker',
    desc: '验证 Marker 动态增删改、draggable、showCallout:false、expo-image ImageRef 图标与 ref.selectMarker。',
    action: '记录标记交互',
    precondition: '需在支持 HMS Map Kit 的 HarmonyOS 真机运行。',
    steps:
      '1. 点击「选中故宫 (zoom=16)」「选中景山 (不移动相机)」「取消选中」测试 selectMarker 信息窗与相机联动。\n2. 点击「加载自定义图标」「恢复默认图标」「新增/更新/删除标记」验证 diff 更新。\n3. 手动点击标记（含 showCallout=false 的隐藏信息窗标记）及长按拖拽北海标记，观察 onMarkerClick。',
    expected:
      'selectMarker 正确弹出/关闭信息窗并按 moveCamera 决定是否动画定位；自定义 ImageRef 图标可应用并恢复默认；动态增删改正常且 onMarkerClick 返回对应 marker 对象。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'Polyline、Polygon、Circle 覆盖物与点击',
    desc: '验证折线、多边形、圆形覆盖物的绘制、动态更新、异常条目跳过及各自点击回调。',
    action: '记录覆盖物事件',
    precondition: '需在支持 HMS Map Kit 的 HarmonyOS 真机运行。',
    steps:
      '1. 观察地图上的蓝色折线、半透明多边形与红色圆形覆盖物。\n2. 分别点击「切换样式/更新坐标」「混入非法条目测试」「隐藏/显示覆盖物」。\n3. 点击地图上的折线、多边形与圆形，确认下方记录 onPolylineClick / onPolygonClick / onCircleClick。',
    expected:
      '三类覆盖物按颜色、线宽与坐标正确渲染与增删改；混入点数不足或半径 <=0 的非法条目时自动跳过而不影响有效覆盖物；点击分别触发对应回调。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '地图点击、长按、POI 与相机事件',
    desc: '验证 onMapClick、onMapLongClick、onPOIClick、onCameraMove、onCameraIdle 与 onMapError 事件回传。',
    action: '记录事件摘要',
    precondition:
      '需在支持 HMS Map Kit 的 HarmonyOS 真机运行；onPOIClick 需要已配置 client_id 显示底图 POI。',
    steps:
      '1. 在地图空白处单击与长按，观察 onMapClick / onMapLongClick 坐标回传。\n2. 拖拽或缩放地图后松手，观察 onCameraMove 负载与 onCameraIdle 计数递增。\n3. 若已配置底图瓦片，点击地图上的 POI 标签观察 onPOIClick。',
    expected:
      '单击与长按分别触发 onMapClick / onMapLongClick 并附带有效经纬度；相机拖动触发 onCameraMove 并在静止后触发 onCameraIdle；点击底图 POI 触发 onPOIClick。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: 'GoogleMaps.View 兼容映射与 Ref 命令',
    desc: '验证上游 GoogleMaps.View 在 Android / HarmonyOS 上渲染地图（HarmonyOS 映射到 Map Kit），支持 cameraPosition、mapType、overlay 与 ref。',
    action: '验证 GoogleMaps Ref',
    precondition: '需在支持 HMS Map Kit 的 HarmonyOS 真机运行。',
    steps:
      '1. 观察 GoogleMaps.View（使用 NORMAL mapType、cameraPosition 与 markers/circles）在鸿蒙上渲染同一张 Map Kit 地图。\n2. 点击「切换 SATELLITE / NORMAL」「动画移动到陆家嘴 (duration=300)」「选中外滩标记」「验证 GoogleMaps Ref」。',
    expected:
      'GoogleMaps.View 正常映射到 HarmonyMapView 渲染并响应 ref.setCameraPosition / ref.selectMarker；Google 专属不支持属性（如 mapId/mapToolbarEnabled）安全忽略不崩溃。',
  },
} satisfies Record<string, MapsCaseSpec>;

export const methodCases: Readonly<Record<string, string>> = {
  'HarmonyMaps.View': 'F-02-001',
  'HarmonyMaps.MapType': 'F-02-001',
  'HarmonyMaps.MapColorScheme': 'F-02-001',
  getPermissionsAsync: 'F-05-001',
  requestPermissionsAsync: 'F-05-002',
  useLocationPermissions: 'F-05-003',
  'AppleMaps.MapView#setCameraPosition': 'F-05-004',
  'AppleMaps.MapView#openLookAroundAsync': 'F-05-005',
  'AppleMaps.MapView#selectMarker': 'F-05-006',
  'AppleMaps.MapView#selectAnnotation': 'F-05-007',
  'GoogleMaps.MapView#setCameraPosition': 'F-05-008',
  'GoogleMaps.MapView#selectMarker': 'F-05-009',
};

export const expoMapsSections: MapsSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出、权限与降级边界',
    data: [mapsCases['F-01-001'], mapsCases['F-01-002'], mapsCases['F-01-003']],
  },
  {
    id: 'F-02',
    title: 'F-02 地图初始化、相机与图层设置',
    data: [mapsCases['F-02-001'], mapsCases['F-02-002'], mapsCases['F-02-003']],
  },
  {
    id: 'F-03',
    title: 'F-03 标记、覆盖物与地图事件',
    data: [mapsCases['F-03-001'], mapsCases['F-03-002'], mapsCases['F-03-003']],
  },
  {
    id: 'F-04',
    title: 'F-04 GoogleMaps 跨平台映射',
    data: [mapsCases['F-04-001']],
  },
  {
    id: 'F-05',
    title: 'F-05 独立权限与地图 Ref 方法',
    data: [
      {
        id: 'F-05-001',
        title: '单独查询地图定位权限',
        desc: '仅查询现有定位权限，校验状态字段。',
        action: '查询地图定位权限',
        expected:
          'status 为 granted、denied 或 undetermined，granted 与 status 一致，canAskAgain 为布尔值。',
      },
      {
        id: 'F-05-002',
        title: '单独请求地图定位权限',
        desc: '处理系统授权提示，比较返回状态与选择。',
        action: '请求地图定位权限',
        expected:
          'status 为 granted、denied 或 undetermined，granted 与 status 一致，canAskAgain 为布尔值。',
      },
      {
        id: 'F-05-003',
        title: '地图定位权限 Hook',
        desc: '读取 Hook 当前状态，复查 getter 与页面回显。',
        action: '刷新 Hook 状态',
        expected:
          'status 为 granted、denied 或 undetermined，granted 与 status 一致，canAskAgain 为布尔值。',
      },
      {
        id: 'F-05-004',
        title: 'AppleMaps 移动地图相机',
        desc: '通过 Ref 变更固定坐标和缩放，核对地图位置。',
        action: '移动相机到目标',
        expected: '地图移动到传入坐标，缩放改变，手势仍可用。',
      },
      {
        id: 'F-05-005',
        title: '打开 Apple Look Around',
        desc: '在 Apple 地图中为内置坐标打开街景。',
        action: '打开街景',
        expected: '支持该坐标街景时可打开 Look Around。',
      },
      {
        id: 'F-05-006',
        title: 'AppleMaps 选中标记',
        desc: '通过 Ref 选中内置点位，查看地图上的选中状态。',
        action: '选中测试点',
        expected: '测试点显示选中效果，页面可以继续操作。',
      },
      {
        id: 'F-05-007',
        title: 'AppleMaps 选中注记',
        desc: '通过 Ref 选中内置点位，查看地图上的选中状态。',
        action: '选中测试点',
        expected: '测试点显示选中效果，页面可以继续操作。',
      },
      {
        id: 'F-05-008',
        title: 'GoogleMaps 移动地图相机',
        desc: '通过 Ref 变更固定坐标和缩放，核对地图位置。',
        action: '移动相机到目标',
        expected: '地图移动到传入坐标，缩放改变，手势仍可用。',
      },
      {
        id: 'F-05-009',
        title: 'GoogleMaps 选中标记',
        desc: '通过 Ref 选中内置点位，查看地图上的选中状态。',
        action: '选中测试点',
        expected: '测试点显示选中效果，页面可以继续操作。',
      },
    ],
  },
];
