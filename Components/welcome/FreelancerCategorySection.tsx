// Built from Figma "Creators by category" for the Freelancer home (frame 13431:47522, 440 x 348).
// The Brand home uses the identical frame (13506:22390, same layers, images and keyframes), so it reuses this component.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
// Visible background is the static "BG v2 – Neon Flow" layer (the animated "Abstract Art" layer is hidden in Figma).
// Every icon layer with keyframes plays on the shared 18s page clock (motionDataFreelancer.ts).
import { LinearGradient } from 'expo-linear-gradient';
import React, { startTransition, useContext, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Image } from '@/Components/ui/AppImage';
import { A } from './assets';
import { FC_CARDS, FC_IMG, type FcCard, type FcLayer } from './freelancerCategoryData';
import { ClockContext, MotionReveal, MotionView } from './keyframes';
import PageDots from './PageDots';
import { FILL, T, type SectionProps } from './primitives';

const CARD_W = 100;
const CARD_H = 104;
const COL_STEP = 116;
const ROW_STEP = 120;
const COLS = 13;
// Grid frame sits at x=16 and clips at the section's right edge; keep a 16pt gutter after the last column.
const GRID_LEFT = 16;
const GRID_CONTENT_W = (COLS - 1) * COL_STEP + CARD_W + 16;
// Columns on screen before the grid is scrolled (424pt wide viewport / 116pt columns). Each card carries
// several keyframed layers, so the other columns mount just after these, as a transition.
const FIRST_COLS = 4;
const GRID_VIEW_W = 440 - GRID_LEFT;
// Column → its cards, in drawing order.
const COLUMNS = Array.from({ length: COLS }, (_, col) => FC_CARDS.filter((c) => c.col === col));

/**
 * Hands one grid column a copy of the section's clock that only advances while the column is within a
 * column's width of the visible part of the grid (the sideways counterpart of SectionClock): most of the
 * grid's keyframed layers sit in columns that are scrolled out of view.
 */
function ColumnClock({ col, scrollX, children }: { col: number; scrollX: SharedValue<number>; children: React.ReactNode }) {
  const clock = useContext(ClockContext);
  const local = useSharedValue(0);
  useAnimatedReaction(
    () => {
      if (!clock) return -1;
      const left = col * COL_STEP - scrollX.value;
      return left < GRID_VIEW_W + COL_STEP && left + CARD_W > -COL_STEP ? clock.value : -1;
    },
    (t) => {
      if (t >= 0) local.value = t;
    },
    [clock, col, scrollX],
  );
  return <ClockContext.Provider value={local}>{children}</ClockContext.Provider>;
}

function Layer({ l }: { l: FcLayer }) {
  const [left, top, width, height] = l.box;
  const pos = { position: 'absolute' as const, left, top, width, height };
  let content: React.ReactNode = null;
  if (l.img && l.ir) {
    const [il, it, iw, ih] = l.ir;
    const img = <Image source={FC_IMG[l.img]} resizeMode="stretch" style={{ position: 'absolute', left: il, top: it, width: iw, height: ih }} />;
    content = l.pe && l.id
      // Stroke draw-on: clip grows across the stroke image
      ? (
        <MotionReveal id={l.id} width={iw} style={{ position: 'absolute', left: il, top: it, height: ih }}>
          <Image source={FC_IMG[l.img]} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: iw, height: ih }} />
        </MotionReveal>
      )
      : img;
  }
  const children = l.ch?.map((c, i) => <Layer key={i} l={c} />);
  // Rotated layers: keyframe translation is in the parent's space, rotation about the layer's own centre.
  const inner = l.rot !== undefined
    ? <View style={[FILL, { transform: [{ rotate: `${l.rot}deg` }] }]}>{content}{children}</View>
    : <>{content}{children}</>;
  // Stroke layers animate through MotionReveal, not as a moving view.
  if (l.id && !l.pe) return <MotionView id={l.id} pointerEvents="none" style={pos}>{inner}</MotionView>;
  return <View pointerEvents="none" style={pos}>{inner}</View>;
}

function CategoryCard({ card, onAction }: { card: FcCard; onAction: SectionProps['onAction'] }) {
  return (
    <Pressable
      onPress={() => onAction(`Category/${card.label}`)}
      style={{ position: 'absolute', left: card.col * COL_STEP, top: card.row * ROW_STEP, width: CARD_W, height: CARD_H }}
    >
      {/* Card */}
      <View style={{ ...FILL, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' }}>
        <View style={[FILL, { backgroundColor: 'rgb(26, 20, 34)' }]} />
        <LinearGradient colors={['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']} locations={[0.14, 0.86]} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={FILL} />
      </View>
      {/* Label Band */}
      <View style={{ position: 'absolute', left: 0, top: 66, width: CARD_W, height: 38, backgroundColor: 'rgba(255,255,255,0.05)', borderBottomLeftRadius: 18, borderBottomRightRadius: 18 }} />
      <View style={{ position: 'absolute', left: 4, top: 70, width: 92, height: 30, justifyContent: 'center' }}>
        <T numberOfLines={2} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 11, lineHeight: 13.2, color: '#f5f2ed', textAlign: 'center' }}>
          {card.label}
        </T>
      </View>
      {/* GI3 */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 27.45, top: 12, width: 45.1, height: 41.342 }}>
        {card.layers.map((l, i) => <Layer key={i} l={l} />)}
      </View>
    </Pressable>
  );
}

export default function FreelancerCategorySection({ onAction, top = 0 }: SectionProps & { top?: number }) {
  const [allCols, setAllCols] = useState(false);
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { scrollX.value = e.contentOffset.x; });
  useEffect(() => {
    startTransition(() => setAllCols(true));
  }, []);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 348 }}>
      {/* BG: the Creator page's pink wave background (this is the creators section; the freelancers
          section uses the "Neon Flow" background) */}
      <Image source={A.imgCategorySectionBg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 348 }} />
      {/* Bottom Blend (to body) */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(7, 9, 15, 0)', 'rgba(7, 9, 15, 0.25)', 'rgba(7, 9, 15, 0.7)', 'rgba(7, 9, 15, 0.96)', 'rgb(7, 9, 15)']}
        locations={[0, 0.3, 0.6, 0.85, 1]}
        style={{ position: 'absolute', left: 0, top: 148, width: 440, height: 200 }}
      />
      <T style={{ position: 'absolute', left: 16, top: 26, fontFamily: 'Rubik_900Black', fontSize: 20, lineHeight: 26, color: '#ffffff', width: 1000 }}>
        Creators by category
      </T>
      {/* Category grid (13 columns x 2 rows, scrolls sideways) */}
      <Animated.ScrollView
        horizontal
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        style={{ position: 'absolute', left: GRID_LEFT, top: 70, width: 440 - GRID_LEFT, height: 2 * ROW_STEP - (ROW_STEP - CARD_H) }}
        contentContainerStyle={{ width: GRID_CONTENT_W, height: 2 * ROW_STEP - (ROW_STEP - CARD_H) }}
      >
        {COLUMNS.map((cards, col) => (allCols || col < FIRST_COLS) && (
          <ColumnClock key={col} col={col} scrollX={scrollX}>
            {cards.map((c) => <CategoryCard key={c.label} card={c} onAction={onAction} />)}
          </ColumnClock>
        ))}
      </Animated.ScrollView>
      {/* Page dots */}
      <PageDots scrollX={scrollX} contentWidth={GRID_CONTENT_W} viewWidth={GRID_VIEW_W} center={GRID_LEFT + 212} top={70 + 240} />
    </View>
  );
}
