import React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

const DOT = 8;
const STEP = 14; // dot + 6pt gap

type PageDotsProps = {
  /** Horizontal scroll offset of the grid. */
  scrollX: SharedValue<number>;
  /** Full width of the scrolled content, and of the part on screen. */
  contentWidth: number;
  viewWidth: number;
  /** Horizontal centre and top of the row, in the parent's coordinates. */
  center: number;
  top: number;
};

/**
 * Page dots for a sideways-scrolling grid: one dim dot per screenful and a bright one that follows the
 * finger, stretching between two dots on the way. It reaches the last dot exactly at the end of the scroll.
 */
export default function PageDots({ scrollX, contentWidth, viewWidth, center, top }: PageDotsProps) {
  const pages = Math.ceil(contentWidth / viewWidth);
  const maxScroll = contentWidth - viewWidth;
  const activeStyle = useAnimatedStyle(() => {
    const progress = maxScroll > 0 ? Math.min(Math.max(scrollX.value / maxScroll, 0), 1) * (pages - 1) : 0;
    const page = Math.floor(progress);
    const t = progress - page;
    // First half: the front edge runs to the next dot. Second half: the back edge catches up.
    const back = (page + Math.max(0, t * 2 - 1)) * STEP;
    const front = (page + Math.min(1, t * 2)) * STEP + DOT;
    return { left: back, width: front - back };
  }, [maxScroll, pages, scrollX]);

  if (pages < 2) return null;
  const width = (pages - 1) * STEP + DOT;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: center - width / 2, top, width, height: DOT }}>
      {Array.from({ length: pages }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: i * STEP, top: 0, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: '#3a3a40' }} />
      ))}
      <Animated.View style={[{ position: 'absolute', top: 0, height: DOT, borderRadius: DOT / 2, backgroundColor: '#ffffff' }, activeStyle]} />
    </View>
  );
}
