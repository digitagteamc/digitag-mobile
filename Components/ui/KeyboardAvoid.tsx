// Keeps form fields and buttons above the keyboard on both platforms.
// Android runs edge-to-edge (React Native 0.81), so the window no longer resizes for the
// keyboard (adjustResize has no effect): the view has to make room itself, like on iOS.
import React from 'react';
import { KeyboardAvoidingView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

export default function KeyboardAvoid({ children, style, offset = 0 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; offset?: number }) {
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={offset} style={StyleSheet.flatten([styles.fill, style])}>
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
