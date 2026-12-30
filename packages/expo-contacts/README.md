# @expo-rnoh/expo-contacts

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-contacts) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/contacts/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-contacts` 的 HarmonyOS 伴生实现（包含基于 `@kit.ContactsKit` 的 ArkTS 原生模块 `ContactsModule` / `ContactsNextModule` 与 HarmonyOS 配置插件），与官方 `expo-contacts` 配套使用，支持新版面向对象 `Contact` API（`expo-contacts` / `expo-contacts/next`）与旧版函数式 API（`expo-contacts/legacy`）。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-contacts@57.0.9`，当前伴生包版本 `57.0.9-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-contacts
```

代码导入方式与上游 Expo 完全一致：

```ts
// 推荐：新版类式 API（expo-contacts 与 expo-contacts/next 导出一致）
import {
  Contact,
  ContactField,
  ContactsSortOrder,
  requestPermissionsAsync,
} from 'expo-contacts';

// 兼容：旧版函数式 API
import * as LegacyContacts from 'expo-contacts/legacy';
```

### 配置插件（`app.json`）

在 `app.json` / `app.config.js` 中配置 `expo-contacts` 插件后，执行 `expo prebuild -p harmony` 会自动向 HarmonyOS 工程写入通讯录读写权限及权限申请原因字符串资源：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-contacts",
        {
          "contactsPermission": "Allow $(PRODUCT_NAME) to access your contacts."
        }
      ]
    ]
  }
}
```

| 配置项 | 类型 | 默认值 | HarmonyOS 行为说明 |
| --- | --- | --- | --- |
| `contactsPermission` | `string \| false` | `'Allow $(PRODUCT_NAME) to access your contacts'` | `$(PRODUCT_NAME)` 自动替换为 `app.json` 的 `expo.name`（缺省 `'App'`），写入 `entry/src/main/resources/base/element/string.json` 中的 `expo_contacts_read_reason` 与 `expo_contacts_write_reason`，并在 `entry/src/main/module.json5` 中声明 `ohos.permission.READ_CONTACTS` 与 `ohos.permission.WRITE_CONTACTS`（`usedScene.when: "inuse"`，自动解析 `mainElement` 或首个 Ability，默认 `EntryAbility`）。设为 `false` 时跳过权限与字符串资源注入；已存在同名权限时自动去重并保留原有 `reason` / `usedScene`。 |

### 手动配置（未使用 `expo prebuild` 时）

若直接维护 `harmony/` 原生工程，请在 `harmony/entry/src/main/module.json5` 中声明以下权限：

```json5
{
  "module": {
    "requestPermissions": [
      {
        "name": "ohos.permission.READ_CONTACTS",
        "reason": "$string:expo_contacts_read_reason",
        "usedScene": {
          "abilities": ["EntryAbility"],
          "when": "inuse"
        }
      },
      {
        "name": "ohos.permission.WRITE_CONTACTS",
        "reason": "$string:expo_contacts_write_reason",
        "usedScene": {
          "abilities": ["EntryAbility"],
          "when": "inuse"
        }
      }
    ]
  }
}
```

并在 `harmony/entry/src/main/resources/base/element/string.json` 中补充对应文案资源：

```json
{
  "string": [
    {
      "name": "expo_contacts_read_reason",
      "value": "用于读取设备通讯录联系人信息"
    },
    {
      "name": "expo_contacts_write_reason",
      "value": "用于新建、编辑和删除设备通讯录联系人"
    }
  ]
}
```

## API 对照表

本伴生包在 `expo-module.config.json` 中注册两个 HarmonyOS 原生模块：
- `ContactsNextModule`（原生模块名 `ExpoContactsNext`）：支撑主入口 `expo-contacts`（及等效子入口 `expo-contacts/next`）的新版类式 API。
- `ContactsModule`（原生模块名 `ExpoContacts`）：支撑旧版子入口 `expo-contacts/legacy` 的函数式 API。

> **主入口废弃函数提示**：与上游 SDK 57 一致，直接从 `expo-contacts`（或 `expo-contacts/next`）调用 `getContactsAsync`、`addContactAsync`、`presentContactPickerAsync` 等 21 个旧版函数名会在运行时输出迁移警告并抛出错误；如需使用旧版函数式 API，请从 `expo-contacts/legacy` 导入。

### 权限与事件监听（`expo-contacts` / `expo-contacts/next`）

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `getPermissionsAsync` | `() => Promise<ContactsPermissionResponse>` | **支持**。先通过 `bundleManager.getBundleInfoForSelfSync` 校验 `module.json5` 是否同时声明了 `ohos.permission.READ_CONTACTS` 与 `ohos.permission.WRITE_CONTACTS`（未声明直接返回 `granted: false, canAskAgain: false, accessPrivileges: 'none'`）；随后通过 `ExpoPermissions` 检查双权限状态，均已授权返回 `accessPrivileges: 'all'`，否则 `'none'`（HarmonyOS 无 iOS 18+ `'limited'` 模式）。 |
| `requestPermissionsAsync` | `() => Promise<ContactsPermissionResponse>` | **支持**。对已声明的 `ohos.permission.READ_CONTACTS` / `ohos.permission.WRITE_CONTACTS` 发起系统动态授权弹窗，完成后回查最新权限状态返回。 |
| `addContactsChangeListener` | `(listener: () => void) => EventSubscription` | **支持（本模块内变更）**。订阅 `ExpoContactsNext` 的 `contactsDidChange` 事件。当通过本模块新增、更新、删除联系人或通过系统表单保存成功时触发回调；**不监听**外部系统通讯录应用引发的变更。 |
| `removeAllContactsChangeListeners` | `() => void` | **支持**。移除 `contactsDidChange` 的全部监听器。 |

### `Contact` 类（`expo-contacts` / `expo-contacts/next`）

#### 构造、属性与静态方法

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `new Contact(id)` | `constructor(id: string)` | **支持**。校验 `id` 为非空字符串，否则抛出 `ERR_INVALID_ARGUMENT`。 |
| `contact.id` | `readonly id: string` | **支持**。优先使用 `@kit.ContactsKit` 的 `contact.Contact.key`，无 `key` 时回退为数字 `id` 字符串。 |
| `Contact.getAll` | `(options?: ContactQueryOptions) => Promise<Contact[]>` | **支持**。调用 `contact.queryContacts` 拉取通讯录并在 ArkTS 侧执行 `name`（忽略大小写匹配 `fullName`/`givenName`/`familyName`）、`sortOrder`（支持 `'givenName'`/`'familyName'`；`'userDefault'`/`'none'` 保持系统顺序）、`offset` 与 `limit` 过滤排序切片（`limit: 0` 直接返回 `[]`）。iOS 专属 `rawContacts` 选项不生效。 |
| `Contact.getAllDetails` | `<T extends readonly ContactField[]>(fields: T, options?: ContactQueryOptions) => Promise<PartialContactDetails<T>[]>` | **支持**。复用与 `getAll` 相同的筛选排序分页逻辑，按 `fields` 仅返回所请求字段（`fields` 为空时返回全部已适配字段），避免构造大量 `Contact` 实例。 |
| `Contact.getCount` | `() => Promise<number>` | **支持**。返回通讯录联系人总数。 |
| `Contact.hasAny` | `() => Promise<boolean>` | **支持**。通讯录至少存在 1 位联系人时返回 `true`（原生同时兼容 `hasAnyContacts` 别名）。 |
| `Contact.create` | `(contact: CreateContactRecord) => Promise<Contact>` | **支持**。调用 `contact.addContact` 写入新联系人，成功后回查其系统 `key` 作为 `id`（若无读权限则回退数字 ID），触发 `contactsDidChange` 并返回 `Contact` 实例。 |
| `Contact.presentCreateForm` | `(contact?: CreateContactRecord, options?: CreateFormOptions) => Promise<boolean>` | **支持**。调用 `contact.addContactViaUI` 拉起系统新建联系人界面，可预填 `contact` 字段；用户保存成功返回 `true` 并触发变更事件，用户取消（错误码 `16700103`）返回 `false`。iOS 专属 `options` 参数被忽略。 |
| `Contact.presentPicker` | `() => Promise<Contact \| null>` | **支持**。调用 `contact.selectContacts({ isMultiSelect: false })` 拉起系统单选联系人选择器（无需通讯录读写权限）；用户选中后返回带快照的 `Contact` 实例，取消返回 `null`。 |
| `Contact.presentAccessPicker` | `() => Promise<Contact[]>` | **支持（替代实现）**。上游标注 `@platform ios`（iOS 18+ 局部访问选择器），HarmonyOS 侧通过 `contact.selectContacts({ isMultiSelect: true })` 拉起系统多选联系人选择器，返回所选 `Contact` 实例数组（取消返回 `[]`）。 |

#### 实例核心操作方法

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `contact.getDetails` | `<T extends readonly ContactField[]>(fields?: T) => Promise<PartialContactDetails<T>>` | **支持**。若实例来自选择器且持有本地快照则直接读取，否则按 `id` 回查通讯录；按 `fields` 返回已适配的 22 个字段（见下表），未传入 `fields` 时返回全部已适配字段。 |
| `contact.patch` | `(contact: ContactPatch) => Promise<void>` | **支持**。仅更新非 `undefined` 的已适配字段（传入 `null` 清空单值字段，数组字段整组替换），调用 `contact.updateContact` 并清空快照与触发变更事件；未传任何有效可写字段时抛出 `ERR_CONTACT_FIELDS`。 |
| `contact.update` | `(contact: CreateContactRecord) => Promise<void>` | **支持**。将未传入的已适配单值字段重置为 `null`、已适配列表字段重置为 `[]` 后整条覆写，调用 `contact.updateContact` 并触发变更事件。 |
| `contact.delete` | `() => Promise<void>` | **支持**。按 `id` 查找目标 `key` 并调用 `contact.deleteContact` 删除联系人，触发变更事件。 |
| `contact.editWithForm` | `(options?: FormOptions) => Promise<boolean>` | **支持**。按 `id` 查询联系人后调用 `contact.saveToExistingContactViaUI` 拉起系统编辑/保存联系人表单；保存成功返回 `true`、清空快照并触发变更事件，用户取消返回 `false`。iOS 专属 `options` 参数被忽略。 |

#### 实例单值字段读写器

| 字段域 | 方法 | HarmonyOS 支持与映射说明 |
| --- | --- | --- |
| 全名（只读） | `getFullName()` | **支持**。映射 `contact.Name.fullName`；写入姓名组件时自动拼接 `givenName` / `middleName` / `familyName`。 |
| 名字 / 姓氏 / 中间名 | `getGivenName` / `setGivenName`、`getFamilyName` / `setFamilyName`、`getMiddleName` / `setMiddleName` | **支持**。分别映射 `contact.Name` 的 `givenName`、`familyName`、`middleName`。 |
| 姓名读音 | `getPhoneticGivenName` / `setPhoneticGivenName`、`getPhoneticFamilyName` / `setPhoneticFamilyName`、`getPhoneticMiddleName` / `setPhoneticMiddleName` | **支持**。分别映射 `contact.Name` 的 `givenNamePhonetic`、`familyNamePhonetic`、`middleNamePhonetic`。 |
| 昵称 | `getNickname` / `setNickname` | **支持**。虽上游标注 `@platform ios`，HarmonyOS 已映射 `contact.NickName.nickName`，支持单个昵称读写。 |
| 前缀 / 后缀 | `getPrefix` / `setPrefix`、`getSuffix` / `setSuffix` | **支持**。分别映射 `contact.Name` 的 `namePrefix`、`nameSuffix`。 |
| 公司 / 职位 | `getCompany` / `setCompany`、`getJobTitle` / `setJobTitle` | **支持**。分别映射 `contact.Organization` 的 `name`、`title`。 |
| 备注 | `getNote` / `setNote` | **支持**。映射 `contact.Note.noteContent`（HarmonyOS 无需类似 iOS 的额外 entitlement）。 |
| 头像 / 缩略图 | `getImage` / `setImage`、`getThumbnail` | **支持**。映射 `contact.Portrait.uri`；`getThumbnail()` 为只读访问器，返回与 `getImage()` 相同的头像 URI。 |
| 公历生日 | `getBirthday` / `setBirthday` | **支持**。虽上游标注 `@platform ios`，HarmonyOS 已映射至 `contact.events` 中 `labelId === 3` 的生日事件；`month` 为 1–12，写入时执行合法性校验，非法日期抛出 `ERR_CONTACT_DATE`。 |
| 部门 / 公司读音 | `getDepartment` / `setDepartment`、`getPhoneticCompanyName` / `setPhoneticCompanyName` | **不支持（字段缺口）**。`@kit.ContactsKit` 的 `contact.Organization` 无部门与公司读音字段，原生模块未注册对应方法。 |
| 收藏标记 | `getIsFavourite` / `setIsFavourite` | **不支持（字段缺口 / `@platform android`）**。HarmonyOS `contact.Contact` 无收藏标记字段，原生模块未注册对应方法。 |
| 婚前姓 / 非公历生日 | `getMaidenName` / `setMaidenName`、`getNonGregorianBirthday` / `setNonGregorianBirthday` | **不支持（`@platform ios`）**。HarmonyOS 无对应字段，原生模块未注册对应方法。 |

#### 实例列表字段增删改查（CRUD）

> **行 ID 实现说明**：HarmonyOS `@kit.ContactsKit` 的子项列表本身不暴露稳定子项主键，伴生包通过字段内容哈希 + 同值序号生成确定性 `id` 供 `update*` / `delete*` 定位；若底层列表被并发改动导致 `id` 失配，将抛出 `ERR_CONTACT_DETAIL`。

| 列表域 | 方法集合 | HarmonyOS 支持与映射说明 |
| --- | --- | --- |
| 邮箱 | `getEmails` / `addEmail` / `updateEmail` / `deleteEmail` | **支持**。映射 `contact.emails`，返回项含 `id`、`address`、`email`、`label`（缺省 `'other'`）。 |
| 电话 | `getPhones` / `addPhone` / `updatePhone` / `deletePhone` | **支持**。映射 `contact.phoneNumbers`，返回项含 `id`、`number`、`label`（缺省 `'mobile'`）。 |
| 邮寄地址 | `getAddresses` / `addAddress` / `updateAddress` / `deleteAddress` | **支持**。映射 `contact.postalAddresses`，其中 `state` / `region` 均映射至 `region`，`postcode` / `postalCode` 均映射至 `postcode`，缺省 `formatted` 自动拼接各地址段。 |
| 联系人关系 | `getRelations` / `addRelation` / `updateRelation` / `deleteRelation` | **支持**。映射 `contact.relations`（`name` -> `relationName`，`label` -> `labelName`）；`deleteRelation` 同时支持传入对象或 ID 字符串。 |
| 网址 | `getUrlAddresses` / `addUrlAddress` / `updateUrlAddress` / `deleteUrlAddress` | **支持**。映射 `contact.websites`（`url` -> `website`）。注：HarmonyOS `contact.Website` 仅保存 URL 字符串，不保留 `label`。 |
| 纪念日 / 日期 | `getDates` / `addDate` / `updateDate` / `deleteDate` | **支持**。映射 `contact.events` 中非生日事件（`labelId !== 3`），新增写入 `labelId: 0`（缺省 `labelName: 'other'`）；`date.month` 为 1–12，写入前校验合法性。 |
| 附加姓名 | `getExtraNames` / `addExtraName` / `updateExtraName` / `deleteExtraName` | **不支持（字段缺口 / `@platform android`）**。HarmonyOS 仅支持单个昵称（请改用 `getNickname` / `setNickname`），不支持多个附加姓名，未注册对应方法。 |
| 社交资料 | `getSocialProfiles` / `addSocialProfile` / `updateSocialProfile` / `deleteSocialProfile` | **不支持（`@platform ios`）**。HarmonyOS 无对应数据结构，未注册对应方法。 |
| 即时通讯 | `getImAddresses` / `addImAddress` / `updateImAddress` / `deleteImAddress` | **不支持（`@platform ios`）**。新版 `Contact` 类未注册对应方法（注：旧版 `expo-contacts/legacy` 的 `instantMessageAddresses` 字段仍支持读写）。 |

### iOS 专属类与组件（`expo-contacts` / `expo-contacts/next`）

| API | 平台标注 | HarmonyOS 行为说明 |
| --- | --- | --- |
| `Group`（`id`、`getName`、`setName`、`addContact`、`removeContact`、`getContacts`、`delete`、`Group.create`、`Group.getAll`） | `@platform ios` | **不支持**。原生模块未注册 `Group`，回退到上游 `FallbackGroup`，除构造函数与 `id` 外所有方法均抛出 `Error('Not implemented')`。 |
| `Container`（`id`、`getName`、`getType`、`getGroups`、`getContacts`、`Container.getAll`、`Container.getDefault`） | `@platform ios` | **不支持**。原生模块未注册 `Container`，回退到上游 `FallbackContainer`，除构造函数与 `id` 外所有方法均抛出 `Error('Not implemented')`。 |
| `ContactAccessButton`（含静态方法 `isAvailable()` 及 `query` / `caption` / `ignoredEmails` / `ignoredPhoneNumbers` / `tintColor` / `backgroundColor` / `textColor` 属性） | `@platform ios 18.0+` | **不支持（安全降级）**。`ContactAccessButton.isAvailable()` 返回 `false`，组件渲染返回 `null`。 |

### 旧版函数式 API（`expo-contacts/legacy`）

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | **支持**。原生 `ExpoContacts.getContactsAsync` 存在时返回 `true`。 |
| `getPermissionsAsync` / `requestPermissionsAsync` | `() => Promise<ContactsPermissionResponse>` | **支持**。与新版权限逻辑一致，检查并申请 `READ_CONTACTS` 与 `WRITE_CONTACTS`。 |
| `hasContactsAsync` | `() => Promise<boolean>` | **支持**。调用 `contact.queryContacts` 判断是否存在至少一条联系人记录。 |
| `getContactsAsync` | `(contactQuery?: ContactQuery) => Promise<ContactResponse>` | **支持**。支持 `id`（单值或数组）、`name`、`sort`（`'firstName'` / `'lastName'`）、`pageOffset`、`pageSize`（`0` 或省略返回全部）与 `fields` 投影；自动将 `birthday` / `dates` 的月份转换为 0-based 以匹配旧版 JS `Date` 规范；支持 `instantMessageAddresses`、`image` / `rawImage`（`{ uri }`）等字段。iOS 专属 `groupId` / `containerId` / `rawContacts` 不生效。 |
| `getPagedContactsAsync` | `(contactQuery?: ContactQuery) => Promise<ContactResponse>` | **支持**。校验 `pageSize > 0` 后委托 `getContactsAsync` 执行分页查询。 |
| `getContactByIdAsync` | `(id: string, fields?: FieldType[]) => Promise<ExistingContact \| undefined>` | **支持**。按 `id` 精确查询单条联系人并支持 `fields` 投影，未找到返回 `undefined`。 |
| `addContactAsync` | `(contact: Contact, containerId?: string) => Promise<string>` | **支持**。新增联系人并返回 ID（`containerId` 忽略）；自动将旧版 0-based 月份转换为 1-based 存储；`image` 支持 `{ uri }` 对象或字符串。 |
| `updateContactAsync` | `(contact: { id: string } & Partial<ExistingContact>) => Promise<string>` | **支持**。按 `contact.id` 更新联系人字段并返回 `id`。 |
| `removeContactAsync` | `(contactId: string) => Promise<any>` | **支持**。按 `contactId` 删除联系人，成功返回 `true`。 |
| `presentContactPickerAsync` | `() => Promise<ExistingContact \| null>` | **支持**。调用 `contact.selectContacts({ isMultiSelect: false })` 拉起系统单选联系人选择器，取消返回 `null`。 |
| `presentFormAsync` | `(contactId?: string \| null, contact?: Contact \| null, formOptions?: FormOptions) => Promise<any>` | **支持**。传入 `contactId` 时查询已有联系人（并合并可选 `contact` 补丁）后调用 `contact.saveToExistingContactViaUI`；未传 `contactId` 时调用 `contact.addContactViaUI` 打开新建表单。保存成功返回 `true`，用户取消返回 `false`；`formOptions` 忽略。 |
| `addContactsChangeListener` / `onContactsChangeEventName` | `(listener: () => void) => EventSubscription` / `'onContactsChange'` | **支持（本模块内变更）**。订阅 `ExpoContacts` 的 `onContactsChange` 事件，仅在通过本模块增删改联系人时触发。 |
| `shareContactAsync` | `(contactId: string, message: string, shareOptions?: ShareOptions) => Promise<any>` | **不支持（功能缺口）**。原生模块未实现，调用抛出 `UnavailabilityError('Contacts', 'shareContactAsync')`。 |
| `writeContactToFileAsync` | `(contactQuery?: ContactQuery) => Promise<string \| undefined>` | **不支持（功能缺口）**。原生模块未实现 vCard 导出，调用抛出 `UnavailabilityError('Contacts', 'writeContactToFileAsync')`。 |
| `presentAccessPickerAsync` | `() => Promise<string[]>` | **不支持（`@platform ios 18.0+`）**。`ExpoContacts` 未注册该方法（新版多选请使用 `Contact.presentAccessPicker()`）。 |
| `getDefaultContainerIdAsync`、`getContainersAsync`、`getGroupsAsync`、`createGroupAsync`、`updateGroupNameAsync`、`removeGroupAsync`、`addExistingGroupToContainerAsync`、`addExistingContactToGroupAsync`、`removeContactFromGroupAsync` | 见上游旧版签名 | **不支持（`@platform ios`）**。HarmonyOS 无分组与容器接口，调用均抛出 `UnavailabilityError`。 |

### 枚举与核心类型

- **新版枚举（`expo-contacts` / `expo-contacts/next`）**：
  - `ContactField`：联系人字段投影枚举（HarmonyOS 实际支持 22 项，详见上文 `Contact` 字段表）。
  - `ContactsSortOrder`：`UserDefault`、`GivenName`、`FamilyName`、`None`。
  - `NonGregorianCalendar`：非公历日历枚举（`@platform ios`）。
  - `PermissionStatus`：权限状态枚举（透传自 `expo`）。
- **旧版枚举（同时在 `expo-contacts` 与 `expo-contacts/legacy` 导出）**：`Fields`、`SortTypes`、`ContactTypes`、`ContainerTypes`、`CalendarFormats`。
- **核心类型**：`ContactsPermissionResponse`、`ContactQueryOptions`、`ContactDetails`、`PartialContactDetails`、`ContactPatch`、`CreateContactRecord`、`ContactDate`、`NewEmail` / `ExistingEmail`、`NewPhone` / `ExistingPhone`、`NewAddress` / `ExistingAddress`、`NewDate` / `ExistingDate`、`NewRelation` / `ExistingRelation`、`NewUrlAddress` / `ExistingUrlAddress`、`FormOptions`、`CreateFormOptions`、`ContactAccessButtonProps`，以及旧版 `ContactQuery`、`ContactResponse`、`ExistingContact` 等。

### Error Codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_CONTACTS_UNAVAILABLE` | 设备不具备 `SystemCapability.Applications.ContactsData` 系统能力。 |
| `ERR_CONTACTS` | `@kit.ContactsKit` 底层查询、添加、更新或删除操作返回异常（如权限未授或系统错误）。 |
| `ERR_CONTACT_DATE` | 生日或纪念日日期不合法（月份不在 1–12、日期超出当月最大天数、或年份不在 100–9999）。 |
| `ERR_CONTACT_MISSING` | 按指定 `id` 查询、更新、删除或拉起编辑表单时未找到对应联系人。 |
| `ERR_CONTACT_FIELDS` | 调用更新接口时未提供任何有效可写字段。 |
| `ERR_CONTACT_KEY` | 删除联系人时目标联系人记录缺少系统 `key`。 |
| `ERR_CONTACT_PICKER` | 拉起系统联系人选择器失败（用户主动取消不会抛错，而是返回 `null` 或 `[]`）。 |
| `ERR_CONTACT_FORM` | 拉起系统新建或编辑联系人表单失败（用户主动取消不会抛错，而是返回 `false`）。 |
| `ERR_CONTACT_DETAIL` | 新版 `Contact` 子项增删改失败（保存后未找到新行 ID，或目标行 ID 不存在/已变更）。 |
| `ERR_INVALID_ARGUMENT` | 构造 `new Contact(id)` 时传入空字符串或非字符串 ID。 |

### Permissions

| HarmonyOS 权限名 | 用途说明 |
| --- | --- |
| `ohos.permission.READ_CONTACTS` | 读取/查询设备通讯录联系人列表、数量及详情（系统联系人选择器 `presentPicker` / `presentAccessPicker` / `presentContactPickerAsync` 无需该权限）。 |
| `ohos.permission.WRITE_CONTACTS` | 新增、修改、删除设备通讯录联系人。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
