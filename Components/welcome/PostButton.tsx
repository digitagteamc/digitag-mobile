// Creator: Figma "Home – Creator v3 (Illustrations)" (node 13125:16338), static.
// Freelancer: Figma "Bottom Nav (Freelancer)" → "Post Button (fixed)" (13471:151532): orange FAB whose plus
// turns a quarter every 3s, while the "POST HERE" letters light up one after another (keyframes in
// motionDataFreelancer.ts). Brand: blue version of the same (13506:19457).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Path } from 'react-native-svg';
import { A } from './assets';
import { MotionView } from './keyframes';
import { FILL, T, type SectionProps } from './primitives';

const POST_VARIANTS = {
  creator: {
    gradient: ['rgb(255, 140, 200)', 'rgb(255, 35, 151)'] as const,
    shadow: 'rgba(255,35,151,0.55)',
    plus: A.imgPlus,
    pivotId: undefined as string | undefined,
    letterIds: undefined as readonly string[] | undefined,
  },
  freelancer: {
    gradient: ['rgb(255, 166, 110)', 'rgb(242, 105, 48)'] as const,
    shadow: 'rgba(242,105,48,0.55)',
    plus: require('../../assets/welcome/freelancer/nav/fnPlus.png'),
    pivotId: '13471:151534' as string | undefined,
    letterIds: ['13471:151538', '13471:151539', '13471:151540', '13471:151541', '13471:151542', '13471:151543', '13471:151544', '13471:151545'] as readonly string[] | undefined,
  },
  // Brand: Figma "Home – Brand v3" → "Post Button (fixed)" (13506:19457), blue; same motion as Freelancer
  // (keyframes in motionDataBrand.ts).
  brand: {
    gradient: ['rgb(140, 190, 255)', 'rgb(35, 130, 255)'] as const,
    shadow: 'rgba(35,130,255,0.55)',
    plus: 'vector' as const, // Figma vector (white strokes), drawn below so it has no baked-in background
    pivotId: '13506:19459' as string | undefined,
    letterIds: ['13506:19463', '13506:19464', '13506:19465', '13506:19466', '13506:19467', '13506:19468', '13506:19469', '13506:19470'] as readonly string[] | undefined,
  },
  // Agency: the Brand button in gold (no design yet).
  agency: {
    gradient: ['rgb(246, 210, 140)', 'rgb(220, 160, 50)'] as const,
    shadow: 'rgba(220,160,50,0.55)',
    plus: 'vector' as const,
    pivotId: '13506:19459' as string | undefined,
    letterIds: ['13506:19463', '13506:19464', '13506:19465', '13506:19466', '13506:19467', '13506:19468', '13506:19469', '13506:19470'] as readonly string[] | undefined,
  },
};

// "POST HERE" set on an arc: [char, left, top, width, height, rotation matrix a, b].
const LETTERS = [
  ['P', 8.83, 20.04, 13.68, 13.16, 0.67, -0.74],
  ['O', 15.45, 13.05, 13.3, 14.63, 0.81, -0.59],
  ['S', 24.19, 7.82, 10.77, 14.32, 0.91, -0.41],
  ['T', 33.73, 4.59, 8.57, 13.96, 0.98, -0.21],
  ['H', 51.35, 3.14, 9.55, 14.17, 0.98, 0.21],
  ['E', 59.98, 5.79, 9.86, 13.91, 0.91, 0.41],
  ['R', 66.89, 9.52, 12.5, 14.04, 0.81, 0.59],
  ['E', 73.65, 16.33, 13.01, 12.41, 0.67, 0.74],
] as const;

export default function PostButton({ onAction, variant = 'creator' }: SectionProps & { variant?: keyof typeof POST_VARIANTS }) {
  const v = POST_VARIANTS[variant];
  const plus = (
    <View style={{ position: "absolute", left: 15, width: 26, height: 26, top: 15 }}>
      {v.plus === 'vector'
        ? (
          <Svg width={26} height={26} viewBox="0 0 26 26">
            <Path d="M13 5.41797V20.5846M5.41663 13.0013H20.5833" stroke="#ffffff" strokeWidth={2.81667} strokeLinecap="round" fill="none" />
          </Svg>
        )
        : <Image source={v.plus} resizeMode="stretch" style={FILL} />}
    </View>
  );
  const pivotStyle = { position: "absolute", left: -1, width: 56, height: 56, top: -1 } as const;
  return (
    <>
    {/* Post Button (fixed) */}
    <View pointerEvents="box-none" style={{ position: "absolute", bottom: 0, height: 124, left: 0, width: 440 }}>
      {/* Post FAB */}
      <Pressable onPress={() => onAction("Post FAB")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.28)", left: 192, borderRadius: 28, width: 56, height: 56, top: 18, boxShadow: `0px 6px 8px ${v.shadow}` }}>
        <LinearGradient pointerEvents="none" colors={v.gradient} locations={[0.14, 0.86]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 28 }} />
        {/* Plus Pivot */}
        {v.pivotId ? <MotionView id={v.pivotId} style={pivotStyle}>{plus}</MotionView> : <View style={pivotStyle}>{plus}</View>}
      </Pressable>
      {/* Curved Text */}
      <View pointerEvents="none" style={{ position: "absolute", left: 173, width: 94, height: 94, top: -1 }}>
        {LETTERS.map(([ch, left, top, width, height, a, b], i) => {
          const letter = (
            <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [a, b, 0, 0, -b, a, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
              <T style={{ fontFamily: "Poppins_800ExtraBold", fontSize: 8.5, textAlign: "center", color: "#ffffff" }}>
                {ch}
              </T>
            </View>
          );
          const box = { position: "absolute", height, alignItems: "center", justifyContent: "center", left, top, width, flexDirection: "row" } as const;
          const id = v.letterIds?.[i];
          return id
            ? <MotionView key={i} id={id} style={box}>{letter}</MotionView>
            : <View key={i} style={box}>{letter}</View>;
        })}
      </View>
    </View>
    </>
  );
}
