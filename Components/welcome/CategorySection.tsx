// Generated from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338).
// The Brand home's "Freelancers by Category" (13506:32596) is the same frame, so it reuses this component (shifted down in welcome.tsx).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import { Image } from '@/Components/ui/AppImage';
import { A } from './assets';
import { FC_IMG } from './freelancerCategoryData';
import { MotionView } from './keyframes';
import PageDots from './PageDots';
import { FILL, T, type SectionProps } from './primitives';

const GRID_VIEW_W = 400;
const GRID_CONTENT_W = 605;

// "Content Writing" isn't in the Figma frame. It's added on the Freelancer tab only (withContentWriting)
// so the home matches the freelancer categories in Edit Profile, in the free slot after Growth Specialist.
// Static glass-style icon: tilted gradient page behind, frosted page in front, gradient pen.
const CONTENT_WRITING_SVG = `<svg width="55" height="55" viewBox="0 0 55 55" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="cwBack" x1="20" y1="6" x2="46" y2="40" gradientUnits="userSpaceOnUse"><stop stop-color="#FFB547"/><stop offset="1" stop-color="#FF2397"/></linearGradient>
<linearGradient id="cwGlass" x1="10" y1="14" x2="40" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.15"/></linearGradient>
<linearGradient id="cwPen" x1="30" y1="44" x2="49" y2="24" gradientUnits="userSpaceOnUse"><stop stop-color="#FF2397"/><stop offset="1" stop-color="#FF7A2F"/></linearGradient>
</defs>
<rect x="21" y="7" width="24" height="31" rx="5" transform="rotate(12 33 22.5)" fill="url(#cwBack)"/>
<rect x="10" y="14" width="27" height="34" rx="5.5" fill="url(#cwGlass)" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1"/>
<path d="M16 23H31M16 29H29M16 35H24" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
<path d="M29.5 44.5L31 39L44.5 25.5L49 30L35.5 43.5Z" fill="url(#cwPen)"/>
<path d="M29.5 44.5L31 39L35.5 43.5Z" fill="#FFF1E0"/>
</svg>`;

export default function CategorySection({ onAction, withContentWriting = false }: SectionProps & { withContentWriting?: boolean }) {
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { scrollX.value = e.contentOffset.x; });
  return (
    <>
    {/* Category Section BG: the Freelancer page's "Neon Flow" background (this is the freelancers
        section; the Creators section uses the pink wave background), blended into the page below. */}
    <View style={{ position: "absolute", height: 343, left: 0, top: 24, width: 440 }}>
      <Image source={FC_IMG.fcBg} resizeMode="stretch" style={FILL} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(7, 9, 15, 0)', 'rgba(7, 9, 15, 0.25)', 'rgba(7, 9, 15, 0.7)', 'rgba(7, 9, 15, 0.96)', 'rgb(7, 9, 15)']}
        locations={[0, 0.3, 0.6, 0.85, 1]}
        style={{ position: 'absolute', left: 0, top: 143, width: 440, height: 200 }}
      />
    </View>
    <T style={{ position: "absolute", fontFamily: "Rubik_900Black", lineHeight: 26, left: 20, fontSize: 20, color: "#ffffff", top: 58, textTransform: "uppercase", width: 1000 }}>
      {"Freelancers by Category"}
    </T>
    <T style={{ position: "absolute", fontFamily: "Poppins_400Regular", left: 20, color: "#b4aac4", fontSize: 12, top: 88, width: 1000 }}>
      {"Verified talent for every part of your content"}
    </T>
    <T onPress={() => onAction("See all")} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 380, color: "#ff2397", fontSize: 12, top: 62 }}>
      {"See all"}
    </T>
    {/* Category Grid */}
    <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} showsHorizontalScrollIndicator={false} style={{ position: "absolute", height: 218, left: 20, top: 119, width: GRID_VIEW_W }} contentContainerStyle={{ width: GRID_CONTENT_W, height: 218 }}>
      {/* Category/Photography */}
      <Pressable onPress={() => onAction("Category/Photography")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 0, overflow: "hidden", borderRadius: 18, top: 0, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 77.5, width: 84.5 }}>
          {"Photography"}
        </T>
        {/* GI/Photography */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16578" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <MotionView id="13125:16579" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame10} resizeMode="stretch" style={FILL} />
            </View>
          </MotionView>
          {/* Glass */}
          <MotionView id="13125:16582" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame11} resizeMode="stretch" style={FILL} />
            </View>
            {/* Shutter */}
            <MotionView id="13125:16585" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgShutter} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Lens */}
            <MotionView id="13125:16587" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgLens} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame12} resizeMode="stretch" style={FILL} />
            </View>
            {/* Flash */}
            <MotionView id="13125:16591" style={{ position: "absolute", left: 11.5, width: 29.9, height: 29.9, top: 16.1 }}>
              <Image source={A.imgFlash} resizeMode="stretch" style={FILL} />
            </MotionView>
          </MotionView>
        </View>
      </Pressable>
      {/* Category/Editors */}
      <Pressable onPress={() => onAction("Category/Editors")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 102.5, overflow: "hidden", borderRadius: 18, top: 0, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 77.5, width: 84.5 }}>
          {"Editors"}
        </T>
        {/* GI/Editors */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16625" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow2} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Monitor */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgMonitor} resizeMode="stretch" style={FILL} />
            </View>
            {/* Clips */}
            <MotionView id="13125:16630" style={{ position: "absolute", left: 3.45, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgClips} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Playhead */}
            <MotionView id="13125:16634" style={{ position: "absolute", left: 4.03, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgPlayhead} resizeMode="stretch" style={FILL} />
            </MotionView>
          </View>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Body */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgBody} resizeMode="stretch" style={FILL} />
            </View>
            {/* Head */}
            <MotionView id="13125:16640" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              {/* Face */}
              <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
                <Image source={A.imgFace} resizeMode="stretch" style={FILL} />
              </View>
              {/* Headset */}
              <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
                <Image source={A.imgHeadset} resizeMode="stretch" style={FILL} />
              </View>
            </MotionView>
          </View>
        </View>
      </Pressable>
      {/* Category/Videography */}
      <Pressable onPress={() => onAction("Category/Videography")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 205, overflow: "hidden", borderRadius: 18, top: 0, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 77.5, width: 84.5 }}>
          {"Videography"}
        </T>
        {/* GI/Videography */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16687" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow3} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <MotionView id="13125:16689" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame13} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Frame */}
            <MotionView id="13125:16691" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame14} resizeMode="stretch" style={FILL} />
            </MotionView>
          </View>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame15} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame16} resizeMode="stretch" style={FILL} />
            </View>
          </View>
        </View>
      </Pressable>
      {/* Category/Script Writers */}
      <Pressable onPress={() => onAction("Category/Script Writers")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 307.5, overflow: "hidden", borderRadius: 18, top: 0, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 77.5, width: 84.5 }}>
          {"Script Writers"}
        </T>
        {/* GI/Script Writers */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16732" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow4} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <MotionView id="13125:16733" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame17} resizeMode="stretch" style={FILL} />
            </View>
          </MotionView>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame18} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame19} resizeMode="stretch" style={FILL} />
            </View>
          </View>
        </View>
      </Pressable>
      {/* Category/Voice Over */}
      <Pressable onPress={() => onAction("Category/Voice Over")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 410, overflow: "hidden", borderRadius: 18, top: 0, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 77.5, width: 84.5 }}>
          {"Voice Over"}
        </T>
        {/* GI/Voice Over */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16780" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow5} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <MotionView id="13125:16781" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame20} resizeMode="stretch" style={FILL} />
            </View>
          </MotionView>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame21} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame22} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame23} resizeMode="stretch" style={FILL} />
            </View>
          </View>
        </View>
      </Pressable>
      {/* Category/Social Media */}
      <Pressable onPress={() => onAction("Category/Social Media")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 512.5, overflow: "hidden", borderRadius: 18, top: 0, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 77.5, width: 84.5 }}>
          {"Social Media"}
        </T>
        {/* GI/Social media manager */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16829" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow6} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <MotionView id="13125:16830" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame24} resizeMode="stretch" style={FILL} />
            </View>
          </MotionView>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame25} resizeMode="stretch" style={FILL} />
            </View>
            {/* Dot 1 */}
            <MotionView id="13125:16836" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgDot1} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Dot 2 */}
            <MotionView id="13125:16838" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgDot2} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Dot 3 */}
            <MotionView id="13125:16840" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgDot3} resizeMode="stretch" style={FILL} />
            </MotionView>
          </View>
        </View>
      </Pressable>
      {/* Category/Styling & Makeup */}
      <Pressable onPress={() => onAction("Category/Styling & Makeup")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 0, overflow: "hidden", borderRadius: 18, top: 114, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 71, width: 84.5 }}>
          {"Styling & Makeup"}
        </T>
        {/* GI/Styling & makeup */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16888" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow7} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <MotionView id="13125:16889" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame26} resizeMode="stretch" style={FILL} />
            </View>
          </MotionView>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame27} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame28} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame29} resizeMode="stretch" style={FILL} />
            </View>
          </View>
        </View>
      </Pressable>
      {/* Category/Fashion Design */}
      <Pressable onPress={() => onAction("Category/Fashion Design")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 102.5, overflow: "hidden", borderRadius: 18, top: 114, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 71, width: 84.5 }}>
          {"Fashion Design"}
        </T>
        {/* GI/Fashion Designers */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16959" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow8} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <MotionView id="13125:16960" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame30} resizeMode="stretch" style={FILL} />
            </View>
          </MotionView>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame31} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame32} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame33} resizeMode="stretch" style={FILL} />
            </View>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame34} resizeMode="stretch" style={FILL} />
            </View>
          </View>
        </View>
      </Pressable>
      {/* Category/Models */}
      <Pressable onPress={() => onAction("Category/Models")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 205, overflow: "hidden", borderRadius: 18, top: 114, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 77.5, width: 84.5 }}>
          {"Models"}
        </T>
        {/* GI/Modals */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:16998" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow9} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Flash */}
            <MotionView id="13125:17000" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFlash1} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Card */}
            <MotionView id="13125:17002" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgCard} resizeMode="stretch" style={FILL} />
            </MotionView>
          </View>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame35} resizeMode="stretch" style={FILL} />
            </View>
            {/* Person */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgPerson} resizeMode="stretch" style={FILL} />
            </View>
          </View>
        </View>
      </Pressable>
      {/* Category/Property Rental */}
      <Pressable onPress={() => onAction("Category/Property Rental")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 307.5, overflow: "hidden", borderRadius: 18, top: 114, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 71, width: 84.5 }}>
          {"Property Rental"}
        </T>
        {/* GI/Property Rental */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:17075" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow10} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Beam */}
            <MotionView id="13125:17077" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgBeam} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Bulb */}
            <MotionView id="13125:17079" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgBulb} resizeMode="stretch" style={FILL} />
            </MotionView>
          </View>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Softbox */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgSoftbox} resizeMode="stretch" style={FILL} />
            </View>
            {/* Mount */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgMount} resizeMode="stretch" style={FILL} />
            </View>
            {/* Diffuser */}
            <MotionView id="13125:17086" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgDiffuser} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Stand */}
            <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgStand} resizeMode="stretch" style={FILL} />
            </View>
          </View>
        </View>
      </Pressable>
      {/* Category/Growth Specialist */}
      <Pressable onPress={() => onAction("Category/Growth Specialist")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 410, overflow: "hidden", borderRadius: 18, top: 114, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 71, width: 84.5 }}>
          {"Growth Specialist"}
        </T>
        {/* GI/Growth Specialist */}
        <View style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          {/* Glow */}
          <MotionView id="13125:17148" pointerEvents="none" style={{ position: "absolute", height: 46, left: 2.3, top: 9.2, width: 50.6 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-22.73%", bottom: "-25%", left: "-22.73%" }}>
              <Image source={A.imgGlow11} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
          {/* Back */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Arrow */}
            <MotionView id="13125:17150" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              {/* Line */}
              <View style={{ position: "absolute", height: 19.55, left: 5.75, top: 5.75, width: 37.95 }}>
                <View style={{ position: "absolute", top: "-48.53%", right: "-31.06%", bottom: "-72.06%", left: "-31.06%" }}>
                  <Image source={A.imgLine} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                </View>
              </View>
              {/* Head */}
              <View style={{ position: "absolute", left: 34.5, width: 9.2, height: 9.2, top: 5.75 }}>
                <View style={{ position: "absolute", top: "-103.12%", right: "-128.12%", bottom: "-153.12%", left: "-128.12%" }}>
                  <Image source={A.imgHead} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                </View>
              </View>
            </MotionView>
          </View>
          {/* Glass */}
          <View style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
            {/* Frame */}
            <MotionView id="13125:17154" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame36} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Frame */}
            <MotionView id="13125:17156" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame37} resizeMode="stretch" style={FILL} />
            </MotionView>
            {/* Frame */}
            <MotionView id="13125:17158" style={{ position: "absolute", left: 0, width: 55.2, height: 55.2, top: 0 }}>
              <Image source={A.imgFrame38} resizeMode="stretch" style={FILL} />
            </MotionView>
          </View>
        </View>
      </Pressable>
      {withContentWriting && (
      /* Category/Content Writing (not in Figma, see CONTENT_WRITING_SVG) */
      <Pressable onPress={() => onAction("Category/Content Writing")} style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 104, left: 512.5, overflow: "hidden", borderRadius: 18, top: 114, width: 92.5 }}>
        <LinearGradient pointerEvents="none" colors={["rgb(26, 20, 34)", "rgb(26, 20, 34)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: -0.06, y: 0.06 }} end={{ x: 1.06, y: 0.94 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18 }} />
        {/* Label Band */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", height: 38, left: -1, top: 65, width: 92.5 }} />
        <T numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 13.2, left: 3, color: "#f5f2ed", fontSize: 11, textAlign: "center", top: 71, width: 84.5 }}>
          {"Content Writing"}
        </T>
        <View pointerEvents="none" style={{ position: "absolute", left: 17.65, width: 55.2, height: 55.2, top: 4.4 }}>
          <SvgXml xml={CONTENT_WRITING_SVG} width={55.2} height={55.2} />
        </View>
      </Pressable>
      )}
    </Animated.ScrollView>
    {/* Page dots */}
    <PageDots scrollX={scrollX} contentWidth={GRID_CONTENT_W} viewWidth={GRID_VIEW_W} center={220} top={349} />
    </>
  );
}
