import { ConfigPlugin } from 'expo/config-plugins';
export type Props = {
    /**
     * A string to set the `NSContactsUsageDescription` permission message.
     * On HarmonyOS, used as the permission reason string for `READ_CONTACTS` and `WRITE_CONTACTS`,
     * or set to `false` to skip declaring HarmonyOS contacts permissions.
     * @default "Allow $(PRODUCT_NAME) to access your contacts"
     * @platform ios
     */
    contactsPermission?: string | false;
};
declare const _default: ConfigPlugin<void | Props>;
export default _default;
