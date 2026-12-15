import React from 'react';

export const View = (props: any) => React.createElement('View', props, props.children);
export const ActivityIndicator = (props: any) =>
  React.createElement('ActivityIndicator', props, props.children);
export const Modal = (props: any) =>
  props.visible ? React.createElement('Modal', props, props.children) : null;
export const KeyboardAvoidingView = (props: any) => React.createElement('KeyboardAvoidingView', props, props.children);
// Classe (como no React Native) para aceitar `ref` e os métodos de rolagem.
export class ScrollView extends React.Component<any> {
  scrollTo(_params?: { x?: number; y?: number; animated?: boolean }) {}

  scrollToEnd(_params?: { animated?: boolean }) {}

  render() {
    return React.createElement('ScrollView', this.props, this.props.children);
  }
}
export class FlatList<ItemT = any> extends React.Component<any> {
  scrollToEnd(_params?: { animated?: boolean }) {}

  render() {
    const {
      data = [],
      renderItem,
      keyExtractor,
      ListEmptyComponent,
      ...rest
    } = this.props;
    const content =
      data.length === 0
        ? typeof ListEmptyComponent === 'function'
          ? React.createElement(ListEmptyComponent)
          : ListEmptyComponent ?? null
        : data.map((item: ItemT, index: number) => {
            const key = keyExtractor ? keyExtractor(item, index) : String(index);
            return React.createElement(
              React.Fragment,
              { key },
              renderItem({ item, index, separators: {} })
            );
          });

    return React.createElement('FlatList', rest, content);
  }
}
export const Text = (props: any) => React.createElement('Text', props, props.children);
export const TextInput = (props: any) => React.createElement('TextInput', props, props.children);
export const Pressable = (props: any) => React.createElement('Pressable', props, props.children);
export const Image = (props: any) => React.createElement('Image', props, props.children);

export const Platform = {
  OS: 'ios',
  select: <T,>(options: { ios?: T; android?: T; default?: T }): T | undefined =>
    options.ios ?? options.default,
};

export const AccessibilityInfo = {
  isReduceMotionEnabled: jest.fn(async () => false),
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
};

export const BackHandler = {
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
};

export const AppState = {
  currentState: 'active',
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
};

export const Animated = {
  View: (props: any) => React.createElement('View', props, props.children),
  Text: (props: any) => React.createElement('Text', props, props.children),
  createAnimatedComponent: (Component: any) => Component,
  Value: class {
    val: number;
    listeners = new Map<string, (state: { value: number }) => void>();
    nextListenerId = 0;
    constructor(val: number) {
      this.val = val;
    }
    setValue(v: number) {
      this.val = v;
      this.listeners.forEach((listener) => listener({ value: v }));
    }
    addListener(listener: (state: { value: number }) => void) {
      const id = String(this.nextListenerId++);
      this.listeners.set(id, listener);
      return id;
    }
    removeListener(id: string) {
      this.listeners.delete(id);
    }
    interpolate(config: { inputRange: number[]; outputRange: Array<number | string> }) {
      const { inputRange, outputRange } = config;
      if (this.val <= inputRange[0]) return outputRange[0];
      const lastIndex = inputRange.length - 1;
      if (this.val >= inputRange[lastIndex]) return outputRange[lastIndex];
      for (let i = lastIndex; i >= 0; i--) {
        if (this.val >= inputRange[i]) return outputRange[i];
      }
      return outputRange[0];
    }
  },
  spring: (val: any, config: any) => ({
    start: (cb?: any) => {
      if (val && typeof val.setValue === 'function' && typeof config?.toValue === 'number') {
        val.setValue(config.toValue);
      }
      if (cb) cb({ finished: true });
    },
    stop: () => {},
  }),
  timing: (val: any, config: any) => ({
    start: (cb?: any) => {
      if (val && typeof val.setValue === 'function' && typeof config?.toValue === 'number') {
        val.setValue(config.toValue);
      }
      if (cb) cb({ finished: true });
    },
    stop: () => {},
  }),
  sequence: (_animations: any[]) => ({
    start: (cb?: any) => {
      if (cb) cb({ finished: true });
    },
    stop: () => {},
  }),
  parallel: (_animations: any[]) => ({
    start: (cb?: any) => {
      if (cb) cb({ finished: true });
    },
    stop: () => {},
  }),
  // Laços infinitos (ex.: ExpressiveLoadingIndicator) não executam a animação interna nos testes.
  loop: (_animation: any) => ({
    start: () => {},
    stop: () => {},
  }),
};

export const Easing = {
  bezier: (_x1: number, _y1: number, _x2: number, _y2: number) => (t: number) => t,
  linear: (t: number) => t,
};

export const StyleSheet = {
  create: <T extends Record<string, any>>(styles: T): T => styles,
  flatten: (style: any): any => {
    if (!style) return {};
    if (Array.isArray(style)) {
      return style.reduce((acc, item) => ({ ...acc, ...StyleSheet.flatten(item) }), {});
    }
    return style;
  },
};

export const useWindowDimensions = () => ({
  width: 360,
  height: 640,
  scale: 1,
  fontScale: 1,
});

export const useColorScheme = jest.fn((): 'light' | 'dark' | null | undefined => 'light');

export const PanResponder = {
  create: (config: Record<string, any>) => ({
    panHandlers: {
      onStartShouldSetResponder: config.onStartShouldSetPanResponder,
      onMoveShouldSetResponder: config.onMoveShouldSetPanResponder,
      onResponderGrant: (event: any) =>
        config.onPanResponderGrant?.(event, { dx: 0, dy: 0 }),
      onResponderMove: (event: any) =>
        config.onPanResponderMove?.(event, { dx: 0, dy: 0 }),
      onResponderRelease: (event: any) =>
        config.onPanResponderRelease?.(event, { dx: 0, dy: 0 }),
      onResponderTerminate: (event: any) =>
        config.onPanResponderTerminate?.(event, { dx: 0, dy: 0 }),
      onResponderTerminationRequest: (event: any) =>
        config.onPanResponderTerminationRequest?.(event, { dx: 0, dy: 0 }) ?? true,
    },
  }),
};
