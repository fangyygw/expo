"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readStylesXMLAsync = readStylesXMLAsync;
exports.getProjectStylesXMLPathAsync = getProjectStylesXMLPathAsync;
exports.getStyleParent = getStyleParent;
exports.getStylesItem = getStylesItem;
exports.setStylesItem = setStylesItem;
exports.removeStylesItem = removeStylesItem;
exports.getAppThemeLightNoActionBarGroup = getAppThemeLightNoActionBarGroup;
exports.getAppThemeGroup = getAppThemeGroup;
exports.assignStylesValue = assignStylesValue;
exports.getStylesGroupAsObject = getStylesGroupAsObject;
const Paths_1 = require("./Paths");
const Resources_1 = require("./Resources");
// Adds support for `tools:x`
const fallbackResourceString = `<?xml version="1.0" encoding="utf-8"?><resources xmlns:tools="http://schemas.android.com/tools"></resources>`;
async function readStylesXMLAsync({ path, fallback = fallbackResourceString, }) {
    return (0, Resources_1.readResourcesXMLAsync)({ path, fallback });
}
async function getProjectStylesXMLPathAsync(projectRoot, { kind } = {}) {
    return (0, Paths_1.getResourceXMLPathAsync)(projectRoot, { kind, name: 'styles' });
}
function ensureDefaultStyleResourceXML(xml) {
    xml = (0, Resources_1.ensureDefaultResourceXML)(xml);
    if (!Array.isArray(xml?.resources?.style)) {
        xml.resources.style = [];
    }
    return xml;
}
function getStyleParent(xml, group) {
    return (0, Resources_1.findResourceGroup)(xml.resources.style, group);
}
function getStylesItem({ name, xml, parent, }) {
    xml = ensureDefaultStyleResourceXML(xml);
    const appTheme = getStyleParent(xml, parent);
    if (!appTheme) {
        return null;
    }
    if (appTheme.item) {
        const existingItem = appTheme.item.filter(({ $: head }) => head.name === name)[0];
        // Don't want to 2 of the same item, so if one exists, we overwrite it
        if (existingItem) {
            return existingItem;
        }
    }
    return null;
}
function setStylesItem({ item, xml, parent, }) {
    xml = ensureDefaultStyleResourceXML(xml);
    let appTheme = getStyleParent(xml, parent);
    if (!appTheme) {
        appTheme = (0, Resources_1.buildResourceGroup)({
            parent: 'Theme.AppCompat.Light.NoActionBar', // Default AppTheme parent
            ...parent,
        });
        xml.resources.style.push(appTheme);
    }
    if (appTheme.item) {
        const existingItem = appTheme.item.filter(({ $: head }) => head.name === item.$.name)[0];
        // Don't want to 2 of the same item, so if one exists, we overwrite it
        if (existingItem) {
            existingItem._ = item._;
            existingItem.$ = item.$;
        }
        else {
            appTheme.item.push(item);
        }
    }
    else {
        appTheme.item = [item];
    }
    return xml;
}
function removeStylesItem({ name, xml, parent, }) {
    xml = ensureDefaultStyleResourceXML(xml);
    const appTheme = getStyleParent(xml, parent);
    if (appTheme?.item) {
        const index = appTheme.item.findIndex(({ $: head }) => head.name === name);
        if (index > -1) {
            appTheme.item.splice(index, 1);
        }
    }
    return xml;
}
/**
 * @deprecated Use `getAppThemeGroup` instead.
 * Matching on both style name and parent leads to prebuild issues, as `AppTheme`
 * style parent might be changed (when edge-to-edge is enabled, for example).
 */
function getAppThemeLightNoActionBarGroup() {
    return { name: 'AppTheme', parent: 'Theme.AppCompat.Light.NoActionBar' };
}
// This is a very common theme so make it reusable.
function getAppThemeGroup() {
    return { name: 'AppTheme' };
}
function assignStylesValue(xml, { add, value, targetApi, name, parent, }) {
    if (add) {
        return setStylesItem({
            xml,
            parent,
            item: (0, Resources_1.buildResourceItem)({
                name,
                targetApi,
                value,
            }),
        });
    }
    return removeStylesItem({
        xml,
        parent,
        name,
    });
}
/**
 * Helper to convert a styles.xml parent's children into a simple k/v pair.
 * Added for testing purposes.
 *
 * @param xml
 * @returns
 */
function getStylesGroupAsObject(xml, group) {
    const xmlGroup = getStyleParent(xml, group);
    return xmlGroup?.item ? (0, Resources_1.getResourceItemsAsObject)(xmlGroup.item) : null;
}
//# sourceMappingURL=Styles.js.map