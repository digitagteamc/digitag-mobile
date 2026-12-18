// Brand / Agency hero carousel: Figma "Home – Brand v3" → "Hero Panel" (node 13506:19692) → "Banner Track" + "Carousel Dots".
// Four banners slide by every 4.5s on the shared 18s clock (keyframes in motionDataBrand.ts):
// 1 Finish your brand profile · 2 Meet creators who fit you · 3 Brief to live in 3 steps · 4 Track ROI in real time.
// Live: the profile ring and task chips (the brand's own profile), the match card (most-followed creator) and the
// campaign card (views / pitches / hires across the brand's own requirements) come from liveData.ts.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Animated, { useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { MotionView, useTrackValue } from './keyframes';
import { compact, useBrandHome, useTopCreators, type BrandHomeStats, type TopUser } from './liveData';
import { PA } from './postsAssets';
import { goldPaint } from './tone';
import { FILL, T, type SectionProps, type WelcomeRoute } from './primitives';

// ---------------------------------------------------------------------------
// Palettes. Brand is the Figma blue; Agency is the same art in gold (blues and violets hue-shifted,
// greens / lime / white kept), with agency copy. Each palette builds its own set of components.

type CopyOverride = Partial<Pick<BannerCopyFields, 'chip' | 'head' | 'sub' | 'cta' | 'route'>>;
type BannerCopyFields = { chip: string; head: string; sub: string; cta: string; route: WelcomeRoute };
type Palette = {
  key: string;
  /** Recolours every #hex / rgba() colour inside a style string. */
  c: (s: string) => string;
  copy: { profile?: CopyOverride; match?: CopyOverride; steps?: CopyOverride; roi?: CopyOverride };
  stepRows: readonly (readonly [string, string])[];
};

const BRAND_PALETTE: Palette = {
  key: 'brand',
  c: (s) => s,
  copy: {},
  stepRows: [['Post brief', 'Diwali Glow Drop'], ['Shortlist', '12 creators picked'], ['Go live', 'Launching today']],
};

const AGENCY_PALETTE: Palette = {
  key: 'agency',
  c: goldPaint,
  copy: {
    profile: { head: 'FINISH YOUR\nAGENCY PROFILE', sub: 'Approved agencies can post campaigns.' },
    match: { sub: 'Discover top creators and freelancers for your clients.' },
    steps: { head: 'HIRE TALENT\nIN 3 STEPS', sub: 'Post a campaign, shortlist talent, TeamC connects you.', cta: 'Post campaign' },
    roi: { sub: 'See views and responses on every campaign.' },
  },
  stepRows: [['Post campaign', 'For your client'], ['Shortlist', 'From the responses'], ['TeamC connects', 'We set up the collab']],
};

function buildHeroBanners(P: Palette) {
  const AnimatedPath = Animated.createAnimatedComponent(Path);

  // Figma gradient transforms converted to start/end points.
  const BANNER_DIR = { start: { x: -0.03, y: 0.32 }, end: { x: 0.9, y: 0.73 } };
  const GLASS_DIR = { start: { x: 0.08, y: -0.06 }, end: { x: 0.68, y: 0.74 } };
  const BLUE_VIOLET = [P.c('#1a8cff'), P.c('#6c47ff')] as const;

  /** Frosted card used all over the Brand hero (fill #0a1236 55% + white sheen + light-blue edge). */
  function glass(radius: number): ViewStyle {
    return {
      backgroundColor: P.c('rgba(10,18,54,0.55)'),
      borderWidth: 1,
      borderColor: P.c('rgba(143,191,255,0.3)'),
      borderRadius: radius,
      boxShadow: P.c('0px 8px 9px rgba(2,6,23,0.45)'),
    };
  }

  function Sheen({ radius, colors = [P.c('rgba(255,255,255,0.1)'), P.c('rgba(255,255,255,0.02)')] }: { radius: number; colors?: readonly [string, string] }) {
    return <LinearGradient pointerEvents="none" colors={colors} {...GLASS_DIR} style={[FILL, { borderRadius: radius }]} />;
  }

  function Arrow() {
    return (
      <Svg width={13} height={13} viewBox="0 0 13 13">
        <Path d="M 2.71 6.5 L 10.29 6.5 M 10.29 6.5 L 7.04 3.25 M 10.29 6.5 L 7.04 9.75" stroke={P.c("#ffffff")} strokeWidth={1.41} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    );
  }

  function Halo() {
    return (
      <Svg pointerEvents="none" width={220} height={220} style={{ position: 'absolute', left: -10, top: -10 }}>
        <Defs>
          <RadialGradient id={`bhHalo${P.key}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={P.c("#3b82ff")} stopOpacity={0.4} />
            <Stop offset="0.6" stopColor={P.c("#6c47ff")} stopOpacity={0.12} />
            <Stop offset="1" stopColor={P.c("#6c47ff")} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={110} cy={110} r={110} fill={`url(#bhHalo${P.key})`} />
      </Svg>
    );
  }

  type BannerCopy = { chipId: string; chip: string; chipW: number; headId: string; head: string; headW: number; subId: string; sub: string; ctaId: string; cta: string; route: WelcomeRoute };
  type BannerProps = SectionProps & { stats: BrandHomeStats | null; topCreator?: TopUser };

  /** Left half of every banner: step chip, heading, sub line and CTA, each with its own entrance. */
  function BannerCopyBlock({ c, onAction }: { c: BannerCopy; onAction: SectionProps['onAction'] }) {
    return (
      <>
        <MotionView id={c.chipId} style={{ position: 'absolute', left: 20, top: 18, width: c.chipW, height: 21, borderRadius: 100, backgroundColor: P.c('rgba(10,18,54,0.5)'), borderWidth: 1, borderColor: P.c('rgba(143,191,255,0.3)'), flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 8, paddingRight: 9, overflow: 'hidden' }}>
          <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: P.c('#9cc8ff') }} />
          <T numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 8.5, lineHeight: 13, letterSpacing: 1.02, color: P.c('#9cc8ff') }}>{c.chip}</T>
        </MotionView>
        <MotionView id={c.headId} style={{ position: 'absolute', left: 20, top: 48, width: c.headW + 20 }}>
          <T style={{ fontFamily: 'Poppins_800ExtraBold', fontSize: 16, lineHeight: 20, letterSpacing: 0.08, color: P.c('#ffffff') }}>{c.head}</T>
        </MotionView>
        <MotionView id={c.subId} style={{ position: 'absolute', left: 20, top: 96, width: 176 }}>
          <T numberOfLines={2} style={{ fontFamily: 'Poppins_500Medium', fontSize: 11, lineHeight: 17, color: P.c('#c9d6f2') }}>{c.sub}</T>
        </MotionView>
        <MotionView id={c.ctaId} onPress={() => onAction('CTA', c.route)} style={{ position: 'absolute', left: 20, top: 149, borderRadius: 100, boxShadow: P.c('0px 4px 8px rgba(26,140,255,0.5)') }}>
          {/* Gradient is the pill itself so it always fills the auto-sized button */}
          <LinearGradient colors={BLUE_VIOLET} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ height: 33, borderRadius: 100, flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 14, paddingRight: 12 }}>
            <T numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 11.5, lineHeight: 17, color: P.c('#ffffff') }}>{c.cta}</T>
            <Arrow />
          </LinearGradient>
        </MotionView>
      </>
    );
  }

  function BannerFrame({ left, colors, children }: { left: number; colors: readonly [string, string, string]; children: React.ReactNode }) {
    return (
      <View style={{ position: 'absolute', left, top: 0, width: 400, height: 200, borderRadius: 24, overflow: 'hidden' }}>
        <LinearGradient pointerEvents="none" colors={colors} locations={[0, 0.55, 1]} {...BANNER_DIR} style={FILL} />
        {children}
        {/* Inside stroke drawn on top, so it doesn't shift the content */}
        <View pointerEvents="none" style={[FILL, { borderRadius: 24, borderWidth: 1, borderColor: P.c('rgba(143,191,255,0.2)') }]} />
      </View>
    );
  }

  // ---------- Banner 1 · Finish your brand profile ----------

  // Full r=44 circle from 12 o'clock, clockwise; the drawn length is the brand's real completion.
  const RING_ARC = 'M 60 52 A 44 44 0 1 1 60 140 A 44 44 0 1 1 60 52';
  const RING_CIRCUMFERENCE = 2 * Math.PI * 44;

  function RingProgress({ percent }: { percent: number }) {
    const len = (RING_CIRCUMFERENCE * Math.max(0, Math.min(100, percent))) / 100;
    const pe = useTrackValue('13506:19716', 'pe');
    const anim = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - pe.value), strokeOpacity: len > 0 && pe.value > 0.005 ? 1 : 0 }));
    const glow = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - pe.value), strokeOpacity: len > 0 && pe.value > 0.005 ? 0.25 : 0 }));
    return (
      <Svg pointerEvents="none" width={196} height={200} style={{ position: 'absolute', left: -8, top: 0 }}>
        <Defs>
          <SvgLinearGradient id={`bhRing${P.key}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={P.c("#5daeff")} />
            <Stop offset="1" stopColor={P.c("#8b6cff")} />
          </SvgLinearGradient>
        </Defs>
        {/* Ring Track */}
        <Circle cx={60} cy={96} r={44} stroke={P.c("rgba(255,255,255,0.1)")} strokeWidth={10} fill="none" />
        {/* Ring Progress: soft glow under the stroke stands in for Figma's blue drop shadow */}
        <AnimatedPath d={RING_ARC} stroke={P.c("#3b82ff")} strokeWidth={18} strokeLinecap="round" fill="none" strokeDasharray={[len, 400]} animatedProps={glow} />
        <AnimatedPath d={RING_ARC} stroke={`url(#bhRing${P.key})`} strokeWidth={10} strokeLinecap="round" fill="none" strokeDasharray={[len, 400]} animatedProps={anim} />
      </Svg>
    );
  }

  function TaskChip({ id, top, width, label, done }: { id: string; top: number; width: number; label: string; done: boolean }) {
    return (
      <MotionView id={id} style={[glass(13), { position: 'absolute', left: 110, top, width, height: 26 }]}>
        <Sheen radius={12} />
        {done ? (
          <View style={{ position: 'absolute', left: 6, top: 5, width: 14, height: 14, borderRadius: 7, backgroundColor: P.c('#22c55e') }}>
            <Svg width={14} height={14} viewBox="0 0 14 14">
              <Path d="M 3.5 7.2 L 6 9.6 L 10.5 4.6" stroke={P.c("#ffffff")} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </View>
        ) : (
          <View style={{ position: 'absolute', left: 6, top: 5, width: 14, height: 14, borderRadius: 7, backgroundColor: P.c('#0a1236'), borderWidth: 1.5, borderColor: P.c('#c8ff0a') }} />
        )}
        <T numberOfLines={1} style={{ position: 'absolute', left: 25, top: 4, fontFamily: 'Poppins_600SemiBold', fontSize: 10, lineHeight: 15, color: done ? P.c('#ffffff') : P.c('#c8ff0a') }}>{label}</T>
      </MotionView>
    );
  }

  function BannerProfile({ onAction, stats }: BannerProps) {
    return (
      <BannerFrame left={0} colors={[P.c('#071028'), P.c('#0e2a7a'), P.c('#1a8cff')]}>
        {/* Brand Art */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 204, top: 0, width: 196, height: 200 }}>
          <Halo />
          <RingProgress percent={stats?.percent ?? 0} />
          <T style={{ position: 'absolute', left: 22, top: 78, width: 60, textAlign: 'center', fontFamily: 'Poppins_800ExtraBold', fontSize: 22, lineHeight: 33, color: P.c('#ffffff') }}>{stats ? `${stats.percent}%` : '—'}</T>
          <T style={{ position: 'absolute', left: 22, top: 104, width: 60, textAlign: 'center', fontFamily: 'Poppins_500Medium', fontSize: 10, lineHeight: 15, color: P.c('#afc3ec') }}>complete</T>
          <TaskChip id="13506:19719" top={52} width={70} label="Logo" done={Boolean(stats?.hasLogo)} />
          <TaskChip id="13506:19724" top={86} width={84} label="Category" done={Boolean(stats?.hasCategory)} />
          <TaskChip id="13506:19729" top={120} width={73} label="City" done={Boolean(stats?.hasCity)} />
        </View>
        <BannerCopyBlock
          onAction={onAction}
          c={{ chipId: '13506:19732', chip: 'STEP 1 · SET UP', chipW: 104, headId: '13506:19735', head: 'FINISH YOUR\nBRAND PROFILE', headW: 126, subId: '13506:19736', sub: 'Complete profiles get more creator replies.', ctaId: '13506:19737', cta: 'Finish in 2 min', route: '/Brands-completeprofile', ...P.copy.profile }}
        />
      </BannerFrame>
    );
  }

  // ---------- Banner 2 · Meet creators who fit you ----------

  function BackCard({ left, top, deg }: { left: number; top: number; deg: number }) {
    return (
      <View style={[glass(18), { position: 'absolute', left, top, width: 104, height: 140, opacity: 0.6, transformOrigin: '0% 0%', transform: [{ rotate: `${deg}deg` }] }]}>
        <Sheen radius={17} />
      </View>
    );
  }

  function BannerMatch({ onAction, topCreator }: BannerProps) {
    const niche = topCreator?.categoryNames?.[0] || 'Creator';
    return (
      <BannerFrame left={412} colors={[P.c('#0b0a2e'), P.c('#2a1f7a'), P.c('#6c47ff')]}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 204, top: 0, width: 196, height: 200 }}>
          <Halo />
          {/* Figma rotation −8° / +8° about the top-left corner */}
          <BackCard left={52} top={26} deg={8} />
          <BackCard left={64} top={22} deg={-8} />
          {/* Match Card: gentle bob + sway */}
          <MotionView id="13506:19746" style={[glass(18), { position: 'absolute', left: 46, top: 22, width: 112, height: 156, overflow: 'hidden' }]}>
            <Sheen radius={17} />
            <Image source={topCreator?.profilePicture ? { uri: topCreator.profilePicture } : PA.defaultAvatar} resizeMode="cover" style={{ position: 'absolute', left: -1, top: -1, width: 112, height: 92 }} />
            <LinearGradient colors={[P.c('rgba(10,18,54,0)'), P.c('rgba(10,18,54,0.9)')]} style={{ position: 'absolute', left: -1, top: 51, width: 112, height: 40 }} />
            <T numberOfLines={1} style={{ position: 'absolute', left: 9, top: 95, fontFamily: 'Poppins_700Bold', fontSize: 11.5, lineHeight: 17, color: P.c('#ffffff') }}>{topCreator?.name || 'Top creators'}</T>
            <T numberOfLines={1} style={{ position: 'absolute', left: 9, top: 111, fontFamily: 'Poppins_500Medium', fontSize: 9.5, lineHeight: 14, color: P.c('#afc3ec') }}>{topCreator ? `${niche} · ${compact(topCreator.followerCount)}` : 'on Digitag'}</T>
            <MotionView id="13506:19751" style={{ position: 'absolute', left: 9, top: 129, width: 66, height: 18, borderRadius: 9, backgroundColor: P.c('#c8ff0a'), alignItems: 'center', justifyContent: 'center' }}>
              <T numberOfLines={1} style={{ fontFamily: 'Poppins_700Bold', fontSize: 9, lineHeight: 14, color: P.c('#0a1236') }}>Top creator</T>
            </MotionView>
          </MotionView>
          {/* Like */}
          <MotionView id="13506:19753" style={{ position: 'absolute', left: 150, top: 138, width: 30, height: 30, borderRadius: 15, boxShadow: P.c('0px 0px 6px rgba(59,130,255,0.8)') }}>
            <LinearGradient colors={BLUE_VIOLET} {...GLASS_DIR} style={[FILL, { borderRadius: 15 }]} />
            <Svg width={30} height={30} viewBox="0 0 30 30">
              <Path d="M 15 21.5 L 9.8 16.4 C 9.21 15.71 8.93 14.81 9 13.91 C 9.08 13.01 9.51 12.18 10.2 11.6 C 10.89 11.01 11.78 10.73 12.68 10.8 C 13.58 10.88 14.42 11.31 15 12 C 15.58 11.31 16.42 10.88 17.32 10.8 C 18.22 10.73 19.11 11.01 19.8 11.6 C 20.49 12.18 20.92 13.01 21 13.91 C 21.07 14.81 20.79 15.71 20.2 16.4 L 15 21.5 Z" fill={P.c("#ffffff")} />
            </Svg>
          </MotionView>
        </View>
        <BannerCopyBlock
          onAction={onAction}
          c={{ chipId: '13506:19756', chip: 'STEP 2 · DISCOVER', chipW: 123, headId: '13506:19759', head: 'MEET CREATORS\nWHO FIT YOU', headW: 133, subId: '13506:19760', sub: 'Discover the most-followed creators in your niche.', ctaId: '13506:19761', cta: 'Find creators', route: '/All-creators', ...P.copy.match }}
        />
      </BannerFrame>
    );
  }

  // ---------- Banner 3 · Brief to live in 3 steps ----------

  function ConnectorProgress() {
    const pe = useTrackValue('13506:19771', 'pe');
    const style = useAnimatedStyle(() => ({ height: 92 * Math.max(0, Math.min(1, pe.value)) }));
    return <Animated.View style={[{ position: 'absolute', left: 40.8, top: 54, width: 2.4, borderRadius: 1.2, backgroundColor: P.c('#5daeff') }, style]} />;
  }

  function StepRow({ id, top, title, sub, icon }: { id: string; top: number; title: string; sub: string; icon: React.ReactNode }) {
    return (
      <MotionView id={id} style={[glass(21), { position: 'absolute', left: 22, top, width: 168, height: 42 }]}>
        <Sheen radius={20} />
        <View style={{ position: 'absolute', left: 3, top: 3, width: 34, height: 34, borderRadius: 17, boxShadow: P.c('0px 0px 5px rgba(59,130,255,0.7)') }}>
          <LinearGradient colors={BLUE_VIOLET} {...GLASS_DIR} style={[FILL, { borderRadius: 17 }]} />
          <Svg width={26} height={26} viewBox="0 0 26 26" style={{ position: 'absolute', left: 4, top: 4 }}>{icon}</Svg>
        </View>
        <T numberOfLines={1} style={{ position: 'absolute', left: 45, top: 5, fontFamily: 'Poppins_700Bold', fontSize: 11, lineHeight: 17, color: P.c('#ffffff') }}>{title}</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 45, top: 21, fontFamily: 'Poppins_500Medium', fontSize: 9, lineHeight: 14, color: P.c('#afc3ec') }}>{sub}</T>
      </MotionView>
    );
  }

  function BannerSteps({ onAction }: SectionProps) {
    return (
      <BannerFrame left={824} colors={[P.c('#061a3a'), P.c('#103c96'), P.c('#2b6bff')]}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 204, top: 0, width: 196, height: 200 }}>
          <Halo />
          {/* Connector + its draw-on progress */}
          <View style={{ position: 'absolute', left: 41, top: 54, width: 2, height: 92, backgroundColor: P.c('rgba(143,191,255,0.35)') }} />
          <ConnectorProgress />
          <StepRow
            id="13506:19772" top={30} title={P.stepRows[0][0]} sub={P.stepRows[0][1]}
            icon={<>
              <Path d="M 7 5 L 15 5 L 19 9 L 19 19 L 7 19 Z" stroke={P.c("#ffffff")} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
              <Path d="M 10 13 L 16 13 M 10 16 L 14 16" stroke={P.c("#ffffff")} strokeWidth={1.8} strokeLinecap="round" fill="none" />
            </>}
          />
          <StepRow
            id="13506:19779" top={78} title={P.stepRows[1][0]} sub={P.stepRows[1][1]}
            icon={<>
              <Circle cx={10} cy={10} r={3} fill={P.c("#ffffff")} />
              <Circle cx={16} cy={11} r={2.5} fill={P.c("#ffffff")} fillOpacity={0.75} />
              <Path d="M 5 19 C 5 17.67 5.53 16.4 6.46 15.46 C 7.4 14.53 8.67 14 10 14 C 11.33 14 12.6 14.53 13.54 15.46 C 14.47 16.4 15 17.67 15 19 Z M 13 19 C 13 17.94 13.42 16.92 14.17 16.17 C 14.92 15.42 15.94 15 17 15 C 18.06 15 19.08 15.42 19.83 16.17 C 20.58 16.92 21 17.94 21 19 Z" fill={P.c("#ffffff")} />
            </>}
          />
          <StepRow
            id="13506:19787" top={126} title={P.stepRows[2][0]} sub={P.stepRows[2][1]}
            icon={<>
              <Path d="M 13 4 C 17 6 19 10 18 14 L 15 17 L 11 17 L 8 14 C 7 10 9 6 13 4 Z" fill={P.c("#ffffff")} />
              <Circle cx={13} cy={10} r={2} fill={P.c("#3b4bff")} />
              <Path d="M 10 18 L 8.5 21 M 16 18 L 17.5 21" stroke={P.c("#ffffff")} strokeWidth={1.6} strokeLinecap="round" fill="none" />
            </>}
          />
        </View>
        <BannerCopyBlock
          onAction={onAction}
          c={{ chipId: '13506:19795', chip: 'STEP 3 · LAUNCH', chipW: 113, headId: '13506:19798', head: 'BRIEF TO LIVE\nIN 3 STEPS', headW: 107, subId: '13506:19799', sub: 'Post a brief, shortlist creators and go live fast.', ctaId: '13506:19800', cta: 'Start campaign', route: '/Brand-Create-Campaign', ...P.copy.steps }}
        />
      </BannerFrame>
    );
  }

  // ---------- Banner 4 · Track ROI in real time ----------

  const BARS = [
    ['13506:19812', 14, 86, 14],
    ['13506:19813', 33, 78, 22],
    ['13506:19814', 52, 82, 18],
    ['13506:19815', 71, 70, 30],
    ['13506:19816', 90, 60, 40],
    ['13506:19817', 109, 66, 34],
  ] as const;

  const ROI_CARD: ViewStyle = { borderWidth: 1, borderColor: P.c('rgba(127,178,255,0.3)'), boxShadow: P.c('0px 8px 10px rgba(2,6,23,0.5)') };
  const ROI_FILL = [P.c('rgba(19,34,94,0.92)'), P.c('rgba(10,18,54,0.92)')] as const;

  function Ticker({ id, left, width, dotId, dot, label }: { id: string; left: number; width: number; dotId?: string; dot: string; label: string }) {
    const dotStyle = { position: 'absolute', left: 9, top: 9, width: 6, height: 6, borderRadius: 3, backgroundColor: dot, boxShadow: `0px 0px 3px ${dot}` } as const;
    return (
      <MotionView id={id} style={[ROI_CARD, { position: 'absolute', left, top: 154, width, height: 26, borderRadius: 13 }]}>
        <LinearGradient colors={ROI_FILL} {...GLASS_DIR} style={[FILL, { borderRadius: 12 }]} />
        {dotId ? <MotionView id={dotId} style={dotStyle} /> : <View style={dotStyle} />}
        <T numberOfLines={1} style={{ position: 'absolute', left: 19, top: 4, fontFamily: 'Poppins_600SemiBold', fontSize: 10, lineHeight: 15, color: P.c('#ffffff') }}>{label}</T>
      </MotionView>
    );
  }

  function BannerRoi({ onAction, stats }: BannerProps) {
    return (
      <BannerFrame left={1236} colors={[P.c('#060b22'), P.c('#0e1f66'), P.c('#2b5cff')]}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 204, top: 0, width: 196, height: 200 }}>
          <Halo />
          <MotionView id="13506:19807" style={[ROI_CARD, { position: 'absolute', left: 20, top: 34, width: 160, height: 112, borderRadius: 20 }]}>
            <LinearGradient colors={ROI_FILL} {...GLASS_DIR} style={[FILL, { borderRadius: 19 }]} />
            <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 11, fontFamily: 'Poppins_500Medium', fontSize: 10, lineHeight: 15, color: P.c('#9fb6e8') }}>Campaign views</T>
            <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 25, fontFamily: 'Poppins_800ExtraBold', fontSize: 34, lineHeight: 51, color: P.c('#ffffff') }}>{compact(stats?.views ?? 0)}</T>
            <View style={{ position: 'absolute', left: 99, top: 9, width: 48, height: 20, borderRadius: 10, backgroundColor: P.c('rgba(200,255,10,0.16)'), alignItems: 'center', justifyContent: 'center' }}>
              <T numberOfLines={1} style={{ fontFamily: 'Poppins_700Bold', fontSize: 9.5, lineHeight: 14, color: P.c('#c8ff0a') }}>{`${stats?.hired ?? 0} hired`}</T>
            </View>
            {BARS.map(([id, left, top, height]) => (
              <MotionView key={id} id={id} style={{ position: 'absolute', left: left - 1, top: top - 1, width: 12, height, borderRadius: 4, overflow: 'hidden' }}>
                <LinearGradient colors={[P.c('#6fb6ff'), P.c('rgba(26,140,255,0.85)')]} style={FILL} />
              </MotionView>
            ))}
            <MotionView id="13506:19818" style={{ position: 'absolute', left: 127, top: 51, width: 12, height: 48, borderRadius: 4, boxShadow: P.c('0px 0px 5px rgba(200,255,10,0.5)') }}>
              <LinearGradient colors={[P.c('#e2ff6b'), P.c('#c8ff0a')]} style={[FILL, { borderRadius: 4 }]} />
            </MotionView>
          </MotionView>
          <Ticker id="13506:19819" left={6} width={92} dotId="13506:19820" dot={P.c("#22c55e")} label={`${stats?.pitches ?? 0} pitches`} />
          <Ticker id="13506:19822" left={104} width={84} dot={P.c("#5daeff")} label={`${stats?.live ?? 0} live`} />
        </View>
        <BannerCopyBlock
          onAction={onAction}
          c={{ chipId: '13506:19825', chip: 'STEP 4 · GROW', chipW: 104, headId: '13506:19828', head: 'TRACK YOUR\nCAMPAIGNS', headW: 102, subId: '13506:19829', sub: 'See views, pitches and hires from every campaign.', ctaId: '13506:19830', cta: 'View insights', route: '/analytics-brand', ...P.copy.roi }}
        />
      </BannerFrame>
    );
  }

  /** The four banners at their track positions, without a track of their own: for the hero panel's shared banner track. */
  function Banners({ onAction }: SectionProps) {
    const { data: stats } = useBrandHome();
    const { data: top } = useTopCreators(false, 1);
    const props = { onAction, stats, topCreator: top[0] };
    return (
      <>
        <BannerProfile {...props} />
        <BannerMatch {...props} />
        <BannerSteps onAction={onAction} />
        <BannerRoi {...props} />
      </>
    );
  }

  /** The sliding banner track; place inside the hero's 400×200 "Banner Viewport". */
  function Track({ onAction }: SectionProps) {
    const { data: stats } = useBrandHome();
    const { data: top } = useTopCreators(false, 1);
    const props = { onAction, stats, topCreator: top[0] };
    return (
      <MotionView id="13506:19709" style={{ position: 'absolute', left: -1, top: -1, width: 1636, height: 200 }}>
        <BannerProfile {...props} />
        <BannerMatch {...props} />
        <BannerSteps onAction={onAction} />
        <BannerRoi {...props} />
      </MotionView>
    );
  }

  /** Brand carousel dots: blue pill sliding over four dots in step with the banners. */
  function Dots() {
    return (
      <View style={{ position: 'absolute', height: 6, left: 195, top: 316, width: 50 }}>
        {[4, 16, 28, 40].map((left) => (
          <View key={left} style={{ position: 'absolute', backgroundColor: P.c('rgba(255,255,255,0.25)'), left, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        ))}
        <MotionView id="13506:19839" style={{ position: 'absolute', backgroundColor: P.c('#3084f2'), height: 6, left: 0, borderRadius: 3, top: 0, width: 14 }} />
      </View>
    );
  }

  return { Track, Banners, Dots };
}

const brand = buildHeroBanners(BRAND_PALETTE);
const agency = buildHeroBanners(AGENCY_PALETTE);

export const BrandBannerTrack = brand.Track;
export const BrandCarouselDots = brand.Dots;
/** Agency hero: the Brand banners in gold with agency copy (no Figma design for Agency yet). */
export const AgencyBanners = agency.Banners;
