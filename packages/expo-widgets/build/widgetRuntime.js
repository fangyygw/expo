import { Button, HStack, Image, ProgressView, Text, VStack, ZStack, Spacer, } from '@expo/ui/swift-ui';
const layouts = new Map();
const ids = new WeakMap();
// Keep closures in the app runtime. Only rendered, serializable data crosses into a card.
export function classifyLayout(layout) {
    if (typeof layout === 'function') {
        const source = ids.get(layout) ?? 'expo-widget-' + layouts.size;
        layouts.set(source, layout);
        ids.set(layout, source);
        return { kind: 'component', source };
    }
    if (typeof layout === 'string') {
        if (layouts.has(layout))
            return { kind: 'component', source: layout };
        try {
            const data = JSON.parse(layout);
            if (data?.root)
                return { kind: 'tree', source: layout };
        }
        catch { }
    }
    throw new TypeError('Expected a widget function or JSON layout');
}
export function reviveWidgetFunction(source, _modifiers = {}) {
    const render = layouts.get(source);
    if (!render)
        throw new TypeError('Widget function is not registered in this runtime');
    return render;
}
export function environmentFor(timestamp, family, scheme) {
    return {
        date: new Date(timestamp),
        widgetFamily: family,
        colorScheme: scheme === 'dark' ? 'dark' : 'light',
        configuration: undefined,
    };
}
// Minifiers rename function components, so resolve known view types by identity.
const names = new Map(Object.entries({ Button, HStack, Image, ProgressView, Text, VStack, ZStack, Spacer }).map(([key, view]) => [view, key]));
export function renderWidgetTree(fn, input, env) {
    let counter = 0;
    function visit(element) {
        const kind = typeof element.type === 'string'
            ? element.type
            : (names.get(element.type) ?? element.type.displayName ?? element.type.name ?? 'Unknown');
        const aliases = {
            Text: 'TextView',
            VStack: 'VStackView',
            HStack: 'HStackView',
            Image: 'ImageView',
        };
        const type = aliases[kind] ?? kind;
        const props = { ...element.props };
        const children = Array.isArray(props.children) ? props.children : [props.children];
        props.children = children
            .flat(Infinity)
            .filter((x) => x != null && typeof x !== 'boolean')
            .map((x) => (typeof x === 'object' ? visit(x) : String(x)));
        if (type === 'Button') {
            props.target ??= '__expo_widgets_target_' + counter++;
            props.onButtonPress = props.onPress;
            delete props.onPress;
        }
        return { type, props };
    }
    return visit(fn(input, env));
}
export function renderVariants(fn, _name, props, date, _source) {
    const variants = {};
    for (const family of ['systemSmall', 'systemMedium', 'systemLarge']) {
        const render = (scheme) => renderWidgetTree(fn, props, environmentFor(date, family, scheme));
        variants[family] = { light: render('light'), dark: render('dark') };
    }
    return variants;
}
//# sourceMappingURL=widgetRuntime.js.map