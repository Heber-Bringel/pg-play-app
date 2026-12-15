import React from 'react';
import type { EdgeInsets } from 'react-native-safe-area-context';

export const SafeAreaInsetsContext = React.createContext<EdgeInsets>({
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
});

export const SafeAreaProvider = (props: any) =>
  React.createElement('SafeAreaProvider', props, props.children);

export const SafeAreaView = (props: any) =>
  React.createElement('SafeAreaView', props, props.children);

export const useSafeAreaInsets = (): EdgeInsets =>
  React.useContext(SafeAreaInsetsContext);
