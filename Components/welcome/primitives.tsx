import React from 'react';
import { Text, TextProps, useWindowDimensions, View } from 'react-native';

/** A screen a live card opens: a path, or a path with params. */
export type WelcomeRoute = string | { pathname: string; params?: Record<string, string> };

/** Width of the Figma frame every welcome section is drawn in. */
export const DESIGN_WIDTH = 440;

export type SectionProps = {
    /**
     * Called with the Figma layer name of whatever was tapped. Live cards also pass
     * the screen they open (`route`); the page decides whether to go there or, when
     * logged out, to Role Selection.
     */
    onAction: (name: string, route?: WelcomeRoute) => void;
    /** Selected role tab (0 Creator, 1 Freelancer, 2 Brand, 3 Agency) for role-specific layers. */
    roleIndex?: number;
};

// width/height are needed as well as the insets: on Android an absolutely
// positioned <Image> ignores insets and falls back to the bitmap's own size.
export const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%' } as const;

/**
 * Text locked to design size. The canvas is absolutely positioned, so letting
 * the OS font scale grow text would push it out of its slot.
 */
export function T(props: TextProps) {
    return <Text allowFontScaling={false} {...props} />;
}

/**
 * Renders children in the 440pt-wide Figma coordinate space and scales the
 * whole thing to the screen width, so every layer keeps its exact position.
 */
export function WelcomeCanvas({ height, children }: { height: number; children: React.ReactNode }) {
    const { width } = useWindowDimensions();
    const scale = width / DESIGN_WIDTH;
    return (
        <View pointerEvents="box-none" style={{ width, height: height * scale }}>
            <View
                pointerEvents="box-none"
                style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: DESIGN_WIDTH,
                    height,
                    transformOrigin: 'left top',
                    transform: [{ scale }],
                }}
            >
                {children}
            </View>
        </View>
    );
}
