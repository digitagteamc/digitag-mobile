// Generated from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, View } from 'react-native';
import { A } from './assets';
import { BrandBannerTrack, BrandCarouselDots } from './BrandHeroBanners';
import { FrozenClock, MotionText, MotionView, RoleTrack } from './keyframes';
import { useHeroDeals } from './liveData';
import { FILL, T, type SectionProps } from './primitives';

// Per-role panel look. Brand = Figma "Home – Brand v3" → "Hero Panel" (13506:19692): its own banners and dots.
const PANEL_VARIANTS = {
  creator: { bg: ['#2a1024', '#0b0d14'] as const, glow: A.imgPanelGlow },
  brand: { bg: ['#0a182a', '#0b0d14'] as const, glow: require('../../assets/welcome/brand/hero/bhPanelGlow.png') },
};

export default function HeroPanel({ onAction, roleIndex = 0, variant = 'creator' }: SectionProps & { variant?: keyof typeof PANEL_VARIANTS }) {
  const v = PANEL_VARIANTS[variant];
  const isBrand = variant === 'brand';
  // Live text for the illustrated deal inbox / payout scenes (newest open deals, this week's open budget).
  const hero = useHeroDeals();
  const [o1, o2, o3] = hero.offers;
  return (
    <>
    {/* Hero Panel */}
    <View style={{ position: "absolute", height: 348, left: "50%", overflow: "hidden", borderBottomLeftRadius: 32, borderBottomRightRadius: 32, top: 280, width: 440, marginLeft: -220 }}>
      <LinearGradient pointerEvents="none" colors={v.bg} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }} />
      {/* Panel Glow */}
      <View pointerEvents="none" style={{ position: "absolute", left: 180, width: 380, height: 380, top: -160 }}>
        <Image source={v.glow} resizeMode="stretch" style={FILL} />
      </View>
      {/* Headline Viewport */}
      <View style={{ position: "absolute", height: 72, left: 20, overflow: "hidden", top: 16, width: 400 }}>
        {/* Headline Track */}
        <RoleTrack index={roleIndex} step={72} style={{ position: "absolute", height: 288, left: 0, top: 0, width: 400 }}>
          {/* Headline/Creator */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 0, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: "#ff2397", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"CREATOR HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Your craft, "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: "#ed2a91", fontSize: 30 }}>
                {"amplified."}
              </T>
            </T>
          </View>
          {/* Headline/Freelancer */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 72, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: "#c8ff0a", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"FREELANCER HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Talent meets "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: "#c8ff0a", fontSize: 30 }}>
                {"demand."}
              </T>
            </T>
          </View>
          {/* Headline/Brand */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 144, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: "#1a8cff", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"BRAND HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Culture, "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: "#1a8cff", fontSize: 30 }}>
                {"on brief."}
              </T>
            </T>
          </View>
          {/* Headline/Agency */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 216, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: "#e87ab4", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"AGENCY HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Rosters, run "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: "#ed2a91", fontSize: 30 }}>
                {"beautifully."}
              </T>
            </T>
          </View>
        </RoleTrack>
      </View>
      {/* Banner Viewport */}
      <View style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", height: 200, left: 20, overflow: "hidden", borderRadius: 24, top: 100, width: 400 }}>
        {/* Banner Track */}
        {isBrand ? <BrandBannerTrack onAction={onAction} /> : (
        <MotionView id="13125:17775" style={{ position: "absolute", height: 200, left: -1, top: -1, width: 1636 }}>
          <BannerSlide1 onAction={onAction} />
          {/* Copy of slide 1 after slide 4 so the carousel keeps moving forward; shown as at t=0 */}
          <FrozenClock>
            <View pointerEvents="none" style={{ position: "absolute", left: 1648, top: 0, width: 400, height: 200 }}>
              <BannerSlide1 onAction={onAction} />
            </View>
          </FrozenClock>
          {/* Banner/Creator Journey */}
          <View style={{ position: "absolute", height: 200, left: 412, overflow: "hidden", borderRadius: 24, top: 0, width: 400 }}>
            <LinearGradient pointerEvents="none" colors={["#4a0830", "#7a0f4e"] as any} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24 }} />
            {/* Glow */}
            <View pointerEvents="none" style={{ position: "absolute", left: 230, width: 260, height: 260, top: -120 }}>
              <View style={{ position: "absolute", top: "-23.08%", right: "-23.08%", bottom: "-23.08%", left: "-23.08%" }}>
                <Image source={A.imgGlow15} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 1 */}
            <View style={{ position: "absolute", left: 150, width: 10, height: 10, top: 24 }}>
              <View style={{ position: "absolute", top: "-0.71%", right: "-0.71%", bottom: "-0.71%", left: "-0.71%" }}>
                <Image source={A.imgSparkle1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 2 */}
            <View style={{ position: "absolute", left: 176, width: 8, height: 8, top: 120 }}>
              <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
                <Image source={A.imgSparkle2} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 3 */}
            <View style={{ position: "absolute", left: 12, width: 8, height: 8, top: 182 }}>
              <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
                <Image source={A.imgSparkle3} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Chip */}
            <MotionView id="13125:17850" style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", left: 20, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 11, top: 16, flexDirection: "row" }}>
              <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 8.5, color: "#ffffff", letterSpacing: 1.02 }}>
                {"START HERE"}
              </T>
            </MotionView>
            <MotionView id="13125:17852" style={{ position: "absolute", left: 20, top: 42 }}>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19, marginBottom: 0 }}>
                {"YOUR CREATOR"}
              </T>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19 }}>
                {"JOURNEY STARTS HERE"}
              </T>
            </MotionView>
            <MotionText id="13125:17853" numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_500Medium", lineHeight: 14, left: 20, opacity: 0.85, fontSize: 10, color: "rgba(255,255,255,0.85)", top: 90, width: 176 }}>
              {"Build your profile, showcase your talent, and connect with brands looking for creators like you."}
            </MotionText>
            {/* CTA */}
            <MotionView id="13125:17854" onPress={() => onAction("CTA", "/(tabs)/profile")} style={{ position: "absolute", backgroundColor: "#ffc21a", gap: 6, alignItems: "center", left: 20, overflow: "hidden", paddingLeft: 16, paddingRight: 14, paddingVertical: 8, borderRadius: 18, top: 150, flexDirection: "row" }}>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 11.5 }}>
                {"Build profile"}
              </T>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 12 }}>
                {"→"}
              </T>
            </MotionView>
            {/* Profile Builder Scene */}
            <View style={{ position: "absolute", height: 200, left: 206, top: 0, width: 194 }}>
              {/* Holo Blob */}
              <MotionView id="13125:17858" style={{ position: "absolute", height: 160, left: 14, opacity: 0.4, top: 26, width: 170 }}>
                <View style={{ position: "absolute", top: "-12.5%", right: "-11.76%", bottom: "-12.5%", left: "-11.76%" }}>
                  <Image source={A.imgHoloBlob1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                </View>
              </MotionView>
              {/* Profile Card */}
              <MotionView id="13125:17859" style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", height: 170, left: 18, borderRadius: 18, top: 16, width: 164, boxShadow: "0px 8px 9px rgba(26,0,26,0.35)" }}>
                {/* Avatar */}
                <View style={{ position: "absolute", left: 11, overflow: "hidden", borderRadius: 22, width: 44, height: 44, top: 11 }}>
                  <LinearGradient pointerEvents="none" colors={["#ffc21a", "#ff7ac0"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 22 }} />
                  {/* Head */}
                  <MotionView id="13125:17861" style={{ position: "absolute", height: 45.88, left: 2, top: 4, width: 39.68 }}>
                    {/* Space Bun L */}
                    <View style={{ position: "absolute", left: 0, width: 14.88, height: 14.88, top: 0 }}>
                      <Image source={A.imgSpaceBunL1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Space Bun R */}
                    <View style={{ position: "absolute", left: 24.8, width: 14.88, height: 14.88, top: 0 }}>
                      <Image source={A.imgSpaceBunL1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Hair Back */}
                    <View style={{ position: "absolute", height: 33.48, left: 2.48, top: 6.2, width: 34.72 }}>
                      <Image source={A.imgHairBack1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Face */}
                    <View style={{ position: "absolute", height: 29.76, left: 6.2, top: 13.64, width: 27.28 }}>
                      <Image source={A.imgFace2} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Bangs */}
                    <View style={{ position: "absolute", height: 7.94, left: 5.58, top: 9.92, width: 28.52 }}>
                      <View style={{ position: "absolute", top: "-7.81%", right: "-2.17%", bottom: "-7.81%", left: "-2.17%" }}>
                        <Image source={A.imgBangs1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                      </View>
                    </View>
                    {/* Pink Streak */}
                    <View style={{ position: "absolute", height: 9.92, left: 11.16, top: 11.16, width: 3.72 }}>
                      <View style={{ position: "absolute", top: "-9.38%", right: "-25%", bottom: "-9.38%", left: "-25%" }}>
                        <Image source={A.imgPinkStreak1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                      </View>
                    </View>
                    {/* Star Clip */}
                    <View style={{ position: "absolute", left: 28.52, width: 6.2, height: 6.2, top: 12.4 }}>
                      <Image source={A.imgStarClip1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Eyes */}
                    <MotionView id="13125:17869" style={{ position: "absolute", height: 7.44, left: 10.54, top: 22.32, width: 18.6 }}>
                      <Image source={A.imgEyes1} resizeMode="stretch" style={FILL} />
                    </MotionView>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 11.78, width: 0.99, height: 0.99, top: 32.24 }}>
                      <Image source={A.imgFreckle1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 13.64, width: 0.99, height: 0.99, top: 33.48 }}>
                      <Image source={A.imgFreckle1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 9.92, width: 0.99, height: 0.99, top: 34.1 }}>
                      <Image source={A.imgFreckle1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 27.28, width: 0.99, height: 0.99, top: 32.24 }}>
                      <Image source={A.imgFreckle1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 25.42, width: 0.99, height: 0.99, top: 33.48 }}>
                      <Image source={A.imgFreckle1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 29.14, width: 0.99, height: 0.99, top: 34.1 }}>
                      <Image source={A.imgFreckle1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Grin */}
                    <View style={{ position: "absolute", height: 3.72, left: 15.5, top: 33.48, width: 8.68 }}>
                      <View style={{ position: "absolute", top: "-12.5%", right: "-5.36%", bottom: "-12.5%", left: "-5.36%" }}>
                        <Image source={A.imgGrin1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                      </View>
                    </View>
                    {/* Tongue */}
                    <View style={{ position: "absolute", height: 1.86, left: 17.98, top: 35.96, width: 3.72 }}>
                      <Image source={A.imgTongue1} resizeMode="stretch" style={FILL} />
                    </View>
                  </MotionView>
                </View>
                {/* Avatar Ring */}
                <View style={{ position: "absolute", left: 8, width: 50, height: 50, top: 8 }}>
                  <Image source={A.imgAvatarRing3} resizeMode="stretch" style={FILL} />
                </View>
                {/* Verified Badge */}
                <MotionView id="13125:17885" style={{ position: "absolute", left: 43, width: 16, height: 16, top: 41 }}>
                  <Image source={A.imgVerifiedBadge} resizeMode="stretch" style={FILL} />
                </MotionView>
                <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 63, fontSize: 12, color: "#ffffff", top: 15, width: 1000 }}>
                  {"Riya Sharma"}
                </T>
                <T style={{ position: "absolute", fontFamily: "Poppins_500Medium", left: 63, fontSize: 8, color: "rgba(255,255,255,0.7)", top: 32, width: 1000 }}>
                  {"Lifestyle creator · 48K"}
                </T>
                {/* Tag #Reels */}
                <MotionView id="13125:17889" style={{ position: "absolute", backgroundColor: "rgba(237,42,145,0.22)", borderWidth: 1, borderColor: "rgba(237,42,145,0.6)", alignItems: "flex-start", left: 11, overflow: "hidden", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 9, top: 63, flexDirection: "row" }}>
                  <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 7.5, color: "#ffffff" }}>
                    {"#Reels"}
                  </T>
                </MotionView>
                {/* Tag #Fashion */}
                <MotionView id="13125:17891" style={{ position: "absolute", backgroundColor: "rgba(192,132,252,0.22)", borderWidth: 1, borderColor: "rgba(192,132,252,0.6)", alignItems: "flex-start", left: 56, overflow: "hidden", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 9, top: 63, flexDirection: "row" }}>
                  <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 7.5, color: "#ffffff" }}>
                    {"#Fashion"}
                  </T>
                </MotionView>
                {/* Tag #Travel */}
                <MotionView id="13125:17893" style={{ position: "absolute", backgroundColor: "rgba(34,197,94,0.22)", borderWidth: 1, borderColor: "rgba(34,197,94,0.6)", alignItems: "flex-start", left: 111, overflow: "hidden", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 9, top: 63, flexDirection: "row" }}>
                  <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 7.5, color: "#ffffff" }}>
                    {"#Travel"}
                  </T>
                </MotionView>
                <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 11, fontSize: 8, color: "rgba(255,255,255,0.75)", top: 87, width: 1000 }}>
                  {"Portfolio"}
                </T>
                {/* Thumb 1 */}
                <MotionView id="13125:17896" style={{ position: "absolute", height: 40, left: 11, top: 99, width: 44 }}>
                  <Image source={A.imgThumb1} resizeMode="stretch" style={FILL} />
                </MotionView>
                {/* Thumb 2 */}
                <MotionView id="13125:17898" style={{ position: "absolute", height: 40, left: 59, top: 99, width: 44 }}>
                  <Image source={A.imgThumb2} resizeMode="stretch" style={FILL} />
                </MotionView>
                {/* Thumb 3 */}
                <MotionView id="13125:17900" style={{ position: "absolute", height: 40, left: 107, top: 99, width: 44 }}>
                  <Image source={A.imgThumb3} resizeMode="stretch" style={FILL} />
                </MotionView>
                <T style={{ position: "absolute", fontFamily: "Poppins_500Medium", left: 11, fontSize: 7.5, color: "rgba(255,255,255,0.75)", top: 147, width: 1000 }}>
                  {"Profile strength"}
                </T>
                <MotionText id="13125:17903" style={{ position: "absolute", fontFamily: "Poppins_700Bold", left: 131, color: "#c8ff0a", fontSize: 8, top: 146, width: 1000 }}>
                  {"100%"}
                </MotionText>
                {/* Bar Track */}
                <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.15)", height: 4, left: 11, borderRadius: 2, top: 159, width: 140 }} />
                {/* Bar Fill */}
                <MotionView id="13125:17905" style={{ position: "absolute", height: 4, left: 11, borderRadius: 2, top: 159, width: 140 }}>
                  <LinearGradient pointerEvents="none" colors={["#ed2a91", "#c8ff0a"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 2 }} />
                </MotionView>
              </MotionView>
              <MotionView id="13125:17906" style={{ position: "absolute", height: 36.31, alignItems: "center", justifyContent: "center", left: 70, top: -2.14, width: 120.86, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.99, -0.1, 0, 0, 0.1, 0.99, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Sticker New Here */}
                  <View style={{ backgroundColor: "#c8ff0a", borderWidth: 2.5, borderColor: "#ffffff", alignItems: "flex-start", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", flexDirection: "row" }}>
                    <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, color: "#1b1020", fontSize: 10 }}>
                      {"main character era"}
                    </T>
                  </View>
                </View>
              </MotionView>
            </View>
          </View>
          {/* Banner/Verified Brands */}
          <View style={{ position: "absolute", height: 200, left: 824, overflow: "hidden", borderRadius: 24, top: 0, width: 400 }}>
            <LinearGradient pointerEvents="none" colors={["#4a0830", "#7a0f4e"] as any} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24 }} />
            {/* Glow */}
            <View pointerEvents="none" style={{ position: "absolute", left: 230, width: 260, height: 260, top: -120 }}>
              <View style={{ position: "absolute", top: "-23.08%", right: "-23.08%", bottom: "-23.08%", left: "-23.08%" }}>
                <Image source={A.imgGlow15} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 1 */}
            <View style={{ position: "absolute", left: 150, width: 10, height: 10, top: 24 }}>
              <View style={{ position: "absolute", top: "-0.71%", right: "-0.71%", bottom: "-0.71%", left: "-0.71%" }}>
                <Image source={A.imgSparkle1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 2 */}
            <View style={{ position: "absolute", left: 176, width: 8, height: 8, top: 120 }}>
              <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
                <Image source={A.imgSparkle2} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 3 */}
            <View style={{ position: "absolute", left: 12, width: 8, height: 8, top: 182 }}>
              <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
                <Image source={A.imgSparkle3} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Chip */}
            <MotionView id="13125:17913" style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", left: 20, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 11, top: 16, flexDirection: "row" }}>
              <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 8.5, color: "#ffffff", letterSpacing: 1.02 }}>
                {"100% VERIFIED"}
              </T>
            </MotionView>
            <MotionView id="13125:17915" style={{ position: "absolute", left: 20, top: 42 }}>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19, marginBottom: 0 }}>
                {"COLLABORATE WITH"}
              </T>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19 }}>
                {"100% VERIFIED BRANDS"}
              </T>
            </MotionView>
            <MotionText id="13125:17916" numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_500Medium", lineHeight: 14, left: 20, opacity: 0.85, fontSize: 10, color: "rgba(255,255,255,0.85)", top: 90, width: 176 }}>
              {"Discover paid collaborations, grow your audience and make every post count with Digitag."}
            </MotionText>
            {/* CTA */}
            <MotionView id="13125:17917" onPress={() => onAction("CTA", "/brand-posts")} style={{ position: "absolute", backgroundColor: "#ffc21a", gap: 6, alignItems: "center", left: 20, overflow: "hidden", paddingLeft: 16, paddingRight: 14, paddingVertical: 8, borderRadius: 18, top: 150, flexDirection: "row" }}>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 11.5 }}>
                {"Explore deals"}
              </T>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 12 }}>
                {"→"}
              </T>
            </MotionView>
            {/* Inbox Card */}
            <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", height: 160, left: 212, borderRadius: 18, top: 20, width: 172 }} />
            <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 226, fontSize: 9, color: "rgba(255,255,255,0.7)", top: 33, width: 1000 }}>
              {"Verified requests"}
            </T>
            {/* New Badge */}
            <MotionView id="13125:17922" style={{ position: "absolute", backgroundColor: "#ed2a91", alignItems: "center", left: 330, overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 9, top: 31, flexDirection: "row" }}>
              <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 8, color: "#ffffff" }}>
                {hero.liveLabel}
              </T>
            </MotionView>
            {/* Offer/Glowly Skincare */}
            <MotionView id="13125:17924" pointerEvents="none" style={{ position: "absolute", backgroundColor: "#ffffff", height: 38, left: 223, borderRadius: 12, top: 54, width: 150 }}>
              {/* Logo */}
              <View style={{ position: "absolute", left: 8, width: 24, height: 24, top: 7 }}>
                <Image source={A.imgLogo} resizeMode="stretch" style={FILL} />
              </View>
              <View style={{ position: "absolute", flexDirection: "column", justifyContent: "center", left: 8, width: 24, height: 24, top: 7 }}>
                <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_700Bold", fontSize: 11, textAlign: "center", color: "#ffffff" }}>
                  {o1.initial}
                </T>
              </View>
              <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 40, color: "#1b1020", fontSize: 9, top: 6, width: 82 }}>
                {o1.name}
              </T>
              <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_500Medium", left: 40, color: "#ed2a91", fontSize: 8, top: 19, width: 82 }}>
                {o1.line}
              </T>
              {/* Check */}
              <View style={{ position: "absolute", left: 126, width: 16, height: 16, top: 11 }}>
                <Image source={A.imgCheck} resizeMode="stretch" style={FILL} />
              </View>
              {/* Tick */}
              <View style={{ position: "absolute", height: 5.5, left: 130.5, top: 16, width: 7 }}>
                <View style={{ position: "absolute", top: "-14.55%", right: "-11.43%", bottom: "-14.55%", left: "-11.43%" }}>
                  <Image source={A.imgTick} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                </View>
              </View>
            </MotionView>
            {/* Offer/FitNest */}
            <MotionView id="13125:17931" style={{ position: "absolute", backgroundColor: "#ffffff", height: 38, left: 223, borderRadius: 12, top: 96, width: 150 }}>
              {/* Logo */}
              <View style={{ position: "absolute", left: 8, width: 24, height: 24, top: 7 }}>
                <Image source={A.imgLogo1} resizeMode="stretch" style={FILL} />
              </View>
              <View style={{ position: "absolute", flexDirection: "column", justifyContent: "center", left: 8, width: 24, height: 24, top: 7 }}>
                <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_700Bold", fontSize: 11, textAlign: "center", color: "#ffffff" }}>
                  {o2.initial}
                </T>
              </View>
              <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 40, color: "#1b1020", fontSize: 9, top: 6, width: 82 }}>
                {o2.name}
              </T>
              <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_500Medium", left: 40, color: "#ed2a91", fontSize: 8, top: 19, width: 82 }}>
                {o2.line}
              </T>
              {/* Check */}
              <View style={{ position: "absolute", left: 126, width: 16, height: 16, top: 11 }}>
                <Image source={A.imgCheck} resizeMode="stretch" style={FILL} />
              </View>
              {/* Tick */}
              <View style={{ position: "absolute", height: 5.5, left: 130.5, top: 16, width: 7 }}>
                <View style={{ position: "absolute", top: "-14.55%", right: "-11.43%", bottom: "-14.55%", left: "-11.43%" }}>
                  <Image source={A.imgTick} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                </View>
              </View>
            </MotionView>
            {/* Offer/Urban Thread */}
            <MotionView id="13125:17938" style={{ position: "absolute", backgroundColor: "#ffffff", height: 38, left: 223, borderRadius: 12, top: 138, width: 150 }}>
              {/* Logo */}
              <View style={{ position: "absolute", left: 8, width: 24, height: 24, top: 7 }}>
                <Image source={A.imgLogo2} resizeMode="stretch" style={FILL} />
              </View>
              <View style={{ position: "absolute", flexDirection: "column", justifyContent: "center", left: 8, width: 24, height: 24, top: 7 }}>
                <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_700Bold", fontSize: 11, textAlign: "center", color: "#ffffff" }}>
                  {o3.initial}
                </T>
              </View>
              <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 40, color: "#1b1020", fontSize: 9, top: 6, width: 82 }}>
                {o3.name}
              </T>
              <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_500Medium", left: 40, color: "#ed2a91", fontSize: 8, top: 19, width: 82 }}>
                {o3.line}
              </T>
              {/* Check */}
              <View style={{ position: "absolute", left: 126, width: 16, height: 16, top: 11 }}>
                <Image source={A.imgCheck} resizeMode="stretch" style={FILL} />
              </View>
              {/* Tick */}
              <View style={{ position: "absolute", height: 5.5, left: 130.5, top: 16, width: 7 }}>
                <View style={{ position: "absolute", top: "-14.55%", right: "-11.43%", bottom: "-14.55%", left: "-11.43%" }}>
                  <Image source={A.imgTick} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                </View>
              </View>
            </MotionView>
            {/* Verified Shield */}
            <MotionView id="13125:17945" style={{ position: "absolute", height: 40, left: 360, top: 150, width: 34 }}>
              <View style={{ position: "absolute", top: "-3.31%", right: "-9.56%", bottom: "-10.92%", left: "-3.68%" }}>
                <Image source={A.imgVerifiedShield} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </MotionView>
          </View>
          {/* Banner/Content to Opportunities */}
          <View style={{ position: "absolute", height: 200, left: 1236, overflow: "hidden", borderRadius: 24, top: 0, width: 400 }}>
            <LinearGradient pointerEvents="none" colors={["#4a0830", "#7a0f4e"] as any} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24 }} />
            {/* Glow */}
            <View pointerEvents="none" style={{ position: "absolute", left: 230, width: 260, height: 260, top: -120 }}>
              <View style={{ position: "absolute", top: "-23.08%", right: "-23.08%", bottom: "-23.08%", left: "-23.08%" }}>
                <Image source={A.imgGlow15} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 1 */}
            <View style={{ position: "absolute", left: 150, width: 10, height: 10, top: 24 }}>
              <View style={{ position: "absolute", top: "-0.71%", right: "-0.71%", bottom: "-0.71%", left: "-0.71%" }}>
                <Image source={A.imgSparkle1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 2 */}
            <View style={{ position: "absolute", left: 176, width: 8, height: 8, top: 120 }}>
              <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
                <Image source={A.imgSparkle2} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Sparkle 3 */}
            <View style={{ position: "absolute", left: 12, width: 8, height: 8, top: 182 }}>
              <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
                <Image source={A.imgSparkle3} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
              </View>
            </View>
            {/* Chip */}
            <MotionView id="13125:17953" style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", left: 20, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 11, top: 16, flexDirection: "row" }}>
              <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 8.5, color: "#ffffff", letterSpacing: 1.02 }}>
                {"DIGITAG PAY"}
              </T>
            </MotionView>
            <MotionView id="13125:17955" style={{ position: "absolute", left: 20, top: 42 }}>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19, marginBottom: 0 }}>
                {"TURN CONTENT INTO"}
              </T>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19 }}>
                {"OPPORTUNITIES"}
              </T>
            </MotionView>
            <MotionText id="13125:17956" numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_500Medium", lineHeight: 14, left: 20, opacity: 0.85, fontSize: 10, color: "rgba(255,255,255,0.85)", top: 90, width: 176 }}>
              {"Discover paid collaborations, grow your audience, and make every post count with Digitag."}
            </MotionText>
            {/* CTA */}
            <MotionView id="13125:17957" onPress={() => onAction("CTA", "/brand-posts")} style={{ position: "absolute", backgroundColor: "#ffc21a", gap: 6, alignItems: "center", left: 20, overflow: "hidden", paddingLeft: 16, paddingRight: 14, paddingVertical: 8, borderRadius: 18, top: 150, flexDirection: "row" }}>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 11.5 }}>
                {"Start earning"}
              </T>
              <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 12 }}>
                {"→"}
              </T>
            </MotionView>
            {/* Bag Secured Scene */}
            <View style={{ position: "absolute", height: 200, left: 206, top: 0, width: 194 }}>
              {/* Holo Blob */}
              <MotionView id="13125:17961" style={{ position: "absolute", height: 160, left: 14, opacity: 0.45, top: 26, width: 170 }}>
                <View style={{ position: "absolute", top: "-12.5%", right: "-11.76%", bottom: "-12.5%", left: "-11.76%" }}>
                  <Image source={A.imgHoloBlob2} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                </View>
              </MotionView>
              <MotionView id="13125:17962" style={{ position: "absolute", height: 158.17, alignItems: "center", justifyContent: "center", left: 44.32, top: 30, width: 101.21, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.99, 0.1, 0, 0, -0.1, 0.99, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Pay Phone */}
                  <View style={{ backgroundColor: "#1b1020", borderWidth: 2, borderColor: "rgba(255,255,255,0.9)", height: 150, overflow: "hidden", borderRadius: 16, boxShadow: "4px 6px 10px 0px rgba(38,0,26,0.5)", width: 86 }}>
                    {/* Screen */}
                    <View style={{ position: "absolute", height: 142, left: 2, overflow: "hidden", borderRadius: 12, top: 2, width: 78 }}>
                      <LinearGradient pointerEvents="none" colors={["#ffe3f1", "#ffffff", "#ffffff"] as any} locations={[0, 0.5, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 12 }} />
                      {/* Notch */}
                      <View style={{ position: "absolute", backgroundColor: "#1b1020", height: 5, left: 28, borderRadius: 3, top: 4, width: 22 }} />
                      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 6, color: "#7a0f4e", fontSize: 6.5, top: 13, width: 1000 }}>
                        {"Digitag Pay"}
                      </T>
                      {/* Success Check */}
                      <MotionView id="13125:17966" style={{ position: "absolute", left: 24, width: 30, height: 30, top: 26 }}>
                        <Image source={A.imgSuccessCheck} resizeMode="stretch" style={FILL} />
                      </MotionView>
                      {/* Amount Block */}
                      <MotionView id="13125:17969" style={{ position: "absolute", height: 26, left: 0, top: 60, width: 78 }}>
                        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ textAlign: "center", position: "absolute", fontFamily: "Poppins_800ExtraBold", height: 20, left: 0, color: "#1b1020", fontSize: 15, top: 0, width: 78 }}>
                          {hero.weekBudget}
                        </T>
                        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ textAlign: "center", position: "absolute", fontFamily: "Poppins_500Medium", height: 8, left: 0, color: "#22a04b", fontSize: 6, top: 18, width: 78 }}>
                          {"open this week"}
                        </T>
                      </MotionView>
                      {/* Row/Glowly Skincare */}
                      <MotionView id="13125:17972" pointerEvents="none" style={{ position: "absolute", backgroundColor: "#f6eef3", height: 18, left: 4, borderRadius: 6, top: 92, width: 70 }}>
                        {/* Logo */}
                        <View style={{ position: "absolute", left: 4, width: 10, height: 10, top: 4 }}>
                          <Image source={A.imgLogo3} resizeMode="stretch" style={FILL} />
                        </View>
                        <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 17, color: "#1b1020", fontSize: 5.5, top: 5, width: 1000 }}>
                          {o1.short}
                        </T>
                        <T style={{ position: "absolute", fontFamily: "Poppins_700Bold", left: 40, color: "#22a04b", fontSize: 5.5, top: 5, width: 1000 }}>
                          {o1.amount}
                        </T>
                      </MotionView>
                      {/* Row/FitNest */}
                      <MotionView id="13125:17976" style={{ position: "absolute", backgroundColor: "#f6eef3", height: 18, left: 4, borderRadius: 6, top: 108, width: 70 }}>
                        {/* Logo */}
                        <View style={{ position: "absolute", left: 4, width: 10, height: 10, top: 4 }}>
                          <Image source={A.imgLogo4} resizeMode="stretch" style={FILL} />
                        </View>
                        <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 17, color: "#1b1020", fontSize: 5.5, top: 5, width: 1000 }}>
                          {o2.short}
                        </T>
                        <T style={{ position: "absolute", fontFamily: "Poppins_700Bold", left: 41, color: "#22a04b", fontSize: 5.5, top: 5, width: 1000 }}>
                          {o2.amount}
                        </T>
                      </MotionView>
                      {/* Row/Urban Thread */}
                      <MotionView id="13125:17980" style={{ position: "absolute", backgroundColor: "#f6eef3", height: 18, left: 4, borderRadius: 6, top: 124, width: 70 }}>
                        {/* Logo */}
                        <View style={{ position: "absolute", left: 4, width: 10, height: 10, top: 4 }}>
                          <Image source={A.imgLogo5} resizeMode="stretch" style={FILL} />
                        </View>
                        <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 17, color: "#1b1020", fontSize: 5.5, top: 5, width: 1000 }}>
                          {o3.short}
                        </T>
                        <T style={{ position: "absolute", fontFamily: "Poppins_700Bold", left: 43, color: "#22a04b", fontSize: 5.5, top: 5, width: 1000 }}>
                          {o3.amount}
                        </T>
                      </MotionView>
                    </View>
                  </View>
                </View>
              </MotionView>
              {/* Money Bag */}
              <MotionView id="13125:17984" style={{ position: "absolute", height: 52, left: 8, top: 112, width: 46 }}>
                <View style={{ position: "absolute", height: 16.07, alignItems: "center", justifyContent: "center", left: 8, top: -2.79, width: 17.26, flexDirection: "row" }}>
                  <View style={{ transform: [{ rotate: "-20deg" }], flexGrow: 0, flexShrink: 0 }}>
                    {/* Knot L */}
                    <View style={{ height: 12, width: 14 }}>
                      <Image source={A.imgKnotL} resizeMode="stretch" style={FILL} />
                    </View>
                  </View>
                </View>
                <View style={{ position: "absolute", height: 16.07, alignItems: "center", justifyContent: "center", left: 19.9, top: 2, width: 17.26, flexDirection: "row" }}>
                  <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ rotate: "20deg" }] }}>
                    {/* Knot R */}
                    <View style={{ height: 12, width: 14 }}>
                      <Image source={A.imgKnotR} resizeMode="stretch" style={FILL} />
                    </View>
                  </View>
                </View>
                {/* Bag Body */}
                <View style={{ position: "absolute", height: 40, left: 1, top: 12, width: 44 }}>
                  <View style={{ position: "absolute", top: 0, right: "-4.55%", bottom: "-7.5%", left: 0 }}>
                    <Image source={A.imgBagBody} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                  </View>
                </View>
                {/* Tie */}
                <View style={{ position: "absolute", backgroundColor: "#ed2a91", height: 5, left: 13, borderRadius: 2.5, top: 11, width: 20 }} />
                <View style={{ position: "absolute", flexDirection: "column", height: 28, justifyContent: "center", left: 0, top: 18, width: 46 }}>
                  <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#7a0f4e", fontSize: 20, textAlign: "center" }}>
                    {"₹"}
                  </T>
                </View>
              </MotionView>
              <MotionView id="13125:17990" style={{ position: "absolute", height: 37.18, alignItems: "center", justifyContent: "center", left: 0.01, top: 20, width: 80.98, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.98, 0.17, 0, 0, -0.17, 0.98, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Sticker Cha-ching */}
                  <View style={{ backgroundColor: "#ed2a91", borderWidth: 2.5, borderColor: "#ffffff", alignItems: "flex-start", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", flexDirection: "row" }}>
                    <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 10, color: "#ffffff" }}>
                      {"cha-ching!"}
                    </T>
                  </View>
                </View>
              </MotionView>
              <MotionView id="13125:17992" style={{ position: "absolute", height: 30.86, alignItems: "center", justifyContent: "center", left: 140, top: 63.74, width: 53.84, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.99, -0.14, 0, 0, 0.14, 0.99, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Chip +25K */}
                  <View style={{ backgroundColor: "#c8ff0a", borderWidth: 2.5, borderColor: "#ffffff", alignItems: "flex-start", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", flexDirection: "row" }}>
                    <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, color: "#1b1020", fontSize: 10 }}>
                      {o1.amount}
                    </T>
                  </View>
                </View>
              </MotionView>
              <MotionView id="13125:17994" style={{ position: "absolute", height: 28.89, alignItems: "center", justifyContent: "center", left: 143.7, top: 118, width: 50.25, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.99, 0.1, 0, 0, -0.1, 0.99, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Chip +12K */}
                  <View style={{ backgroundColor: "#ffc21a", borderWidth: 2.5, borderColor: "#ffffff", alignItems: "flex-start", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", flexDirection: "row" }}>
                    <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, color: "#1b1020", fontSize: 10 }}>
                      {o2.amount}
                    </T>
                  </View>
                </View>
              </MotionView>
              <MotionView id="13125:17996" style={{ position: "absolute", height: 22.05, alignItems: "center", justifyContent: "center", left: 25.21, top: -30, width: 29.22, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.94, 0.34, 0, 0, -0.34, 0.94, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Cash Note 1 */}
                  <View style={{ height: 14, width: 26 }}>
                    <Image source={A.imgCashNote1} resizeMode="stretch" style={FILL} />
                  </View>
                </View>
              </MotionView>
              <MotionView id="13125:17998" style={{ position: "absolute", height: 20.25, alignItems: "center", justifyContent: "center", left: 110, top: -46.73, width: 28.74, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.97, -0.26, 0, 0, 0.26, 0.97, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Cash Note 2 */}
                  <View style={{ height: 14, width: 26 }}>
                    <Image source={A.imgCashNote2} resizeMode="stretch" style={FILL} />
                  </View>
                </View>
              </MotionView>
              <MotionView id="13125:18000" style={{ position: "absolute", height: 18.3, alignItems: "center", justifyContent: "center", left: 167.57, top: -26, width: 28.04, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.98, 0.17, 0, 0, -0.17, 0.98, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Cash Note 3 */}
                  <View style={{ height: 14, width: 26 }}>
                    <Image source={A.imgCashNote3} resizeMode="stretch" style={FILL} />
                  </View>
                </View>
              </MotionView>
              {/* Confetti 1 */}
              <MotionView id="13125:18002" style={{ position: "absolute", backgroundColor: "#ffc21a", height: 9, left: 20, borderRadius: 1.5, top: -14, width: 5 }} />
              <MotionView id="13125:18003" style={{ position: "absolute", height: 10.24, alignItems: "center", justifyContent: "center", left: 48, top: -26.87, width: 9.26, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.82, -0.57, 0, 0, 0.57, 0.82, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Confetti 2 */}
                  <View style={{ backgroundColor: "#c8ff0a", height: 9, borderRadius: 1.5, width: 5 }} />
                </View>
              </MotionView>
              <MotionView id="13125:18004" style={{ position: "absolute", height: 7.78, alignItems: "center", justifyContent: "center", left: 76, top: -38.7, width: 10.17, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.34, -0.94, 0, 0, 0.94, 0.34, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Confetti 3 */}
                  <View style={{ backgroundColor: "#ff5fb0", height: 9, borderRadius: 1.5, width: 5 }} />
                </View>
              </MotionView>
              <MotionView id="13125:18005" style={{ position: "absolute", height: 7.16, alignItems: "center", justifyContent: "center", left: 102.71, top: -21.16, width: 9.99, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [-0.26, -0.97, 0, 0, 0.97, -0.26, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Confetti 4 */}
                  <View style={{ backgroundColor: "#67e8f9", height: 9, borderRadius: 1.5, width: 5 }} />
                </View>
              </MotionView>
              <MotionView id="13125:18006" style={{ position: "absolute", height: 10.11, alignItems: "center", justifyContent: "center", left: 128.17, top: -34.11, width: 9.62, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [-0.77, -0.64, 0, 0, 0.64, -0.77, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Confetti 5 */}
                  <View style={{ backgroundColor: "#ffffff", height: 9, borderRadius: 1.5, width: 5 }} />
                </View>
              </MotionView>
              <MotionView id="13125:18007" style={{ position: "absolute", height: 9.4, alignItems: "center", justifyContent: "center", left: 155.02, top: -43.4, width: 5.77, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [-1, -0.09, 0, 0, 0.09, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Confetti 6 */}
                  <View style={{ backgroundColor: "#c084fc", height: 9, borderRadius: 1.5, width: 5 }} />
                </View>
              </MotionView>
              <MotionView id="13125:18008" style={{ position: "absolute", height: 63, alignItems: "center", justifyContent: "center", left: -2.07, top: 66, width: 47.68, flexDirection: "row" }}>
                <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.99, 0.14, 0, 0, -0.14, 0.99, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
                  {/* Your Reel Card */}
                  <View style={{ borderWidth: 2, borderColor: "#ffffff", height: 58, overflow: "hidden", borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", width: 40 }}>
                    <LinearGradient pointerEvents="none" colors={["#c084fc", "#ed2a91"] as any} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 8 }} />
                    {/* Play */}
                    <View style={{ position: "absolute", height: 11, left: 14, top: 18, width: 9 }}>
                      <View style={{ position: "absolute", top: "-8.1%", right: "-10.65%", bottom: "-8.1%", left: "-5.56%" }}>
                        <Image source={A.imgPlay} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                      </View>
                    </View>
                    <T style={{ position: "absolute", fontFamily: "Poppins_700Bold", left: 3, fontSize: 7, color: "#ffffff", top: 43, width: 1000 }}>
                      {"REEL"}
                    </T>
                  </View>
                </View>
              </MotionView>
            </View>
          </View>
        </MotionView>
        )}
      </View>
      {/* Carousel Dots */}
      {isBrand ? <BrandCarouselDots /> : (
      <View style={{ position: "absolute", height: 6, left: 195, top: 316, width: 50 }}>
        {/* Dot 1 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 4, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Dot 2 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 16, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Dot 3 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 28, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Dot 4 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 40, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Active Indicator */}
        <MotionView id="13125:18016" style={{ position: "absolute", backgroundColor: "#ed2a91", height: 6, left: 0, borderRadius: 3, top: 0, width: 14 }} />
      </View>
      )}
    </View>
    </>
  );
}

function BannerSlide1({ onAction }: SectionProps) {
  return (
    <>
    {/* Banner/Create Connect Collaborate */}
    <View style={{ position: "absolute", height: 200, left: 0, overflow: "hidden", borderRadius: 24, top: 0, width: 400 }}>
      <LinearGradient pointerEvents="none" colors={["#4a0830", "#7a0f4e"] as any} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24 }} />
      {/* Glow */}
      <View pointerEvents="none" style={{ position: "absolute", left: 230, width: 260, height: 260, top: -120 }}>
        <View style={{ position: "absolute", top: "-23.08%", right: "-23.08%", bottom: "-23.08%", left: "-23.08%" }}>
          <Image source={A.imgGlow15} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
        </View>
      </View>
      {/* Sparkle 1 */}
      <View style={{ position: "absolute", left: 150, width: 10, height: 10, top: 24 }}>
        <View style={{ position: "absolute", top: "-0.71%", right: "-0.71%", bottom: "-0.71%", left: "-0.71%" }}>
          <Image source={A.imgSparkle1} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
        </View>
      </View>
      {/* Sparkle 2 */}
      <View style={{ position: "absolute", left: 176, width: 8, height: 8, top: 120 }}>
        <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
          <Image source={A.imgSparkle2} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
        </View>
      </View>
      {/* Sparkle 3 */}
      <View style={{ position: "absolute", left: 12, width: 8, height: 8, top: 182 }}>
        <View style={{ position: "absolute", top: "-0.88%", right: "-0.88%", bottom: "-0.88%", left: "-0.88%" }}>
          <Image source={A.imgSparkle3} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
        </View>
      </View>
      {/* Chip */}
      <MotionView id="13125:17781" style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", left: 20, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 11, top: 16, flexDirection: "row" }}>
        <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 8.5, color: "#ffffff", letterSpacing: 1.02 }}>
          {"DIGITAG"}
        </T>
      </MotionView>
      <MotionView id="13125:17783" style={{ position: "absolute", left: 20, top: 42 }}>
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19, marginBottom: 0 }}>
          {"CREATE. CONNECT."}
        </T>
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_800ExtraBold", color: "#ffc21a", fontSize: 15, letterSpacing: 0.23, lineHeight: 19 }}>
          {"COLLABORATE!"}
        </T>
      </MotionView>
      <MotionText id="13125:17784" numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_500Medium", lineHeight: 14, left: 20, opacity: 0.85, fontSize: 10, color: "rgba(255,255,255,0.85)", top: 90, width: 176 }}>
        {"Find the right brand partnerships, expand your reach and unlock new opportunities."}
      </MotionText>
      {/* CTA */}
      <MotionView id="13125:17785" onPress={() => onAction("CTA")} style={{ position: "absolute", backgroundColor: "#ffc21a", gap: 6, alignItems: "center", left: 20, overflow: "hidden", paddingLeft: 16, paddingRight: 14, paddingVertical: 8, borderRadius: 18, top: 150, flexDirection: "row" }}>
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 11.5 }}>
          {"Get started"}
        </T>
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: "#4a0830", fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 12 }}>
          {"→"}
        </T>
      </MotionView>
      {/* Collab Reel Scene */}
      <View style={{ position: "absolute", height: 200, left: 206, top: 0, width: 194 }}>
        {/* Holo Blob */}
        <MotionView id="13125:17789" style={{ position: "absolute", height: 160, left: 14, opacity: 0.45, top: 24, width: 170 }}>
          <View style={{ position: "absolute", top: "-12.5%", right: "-11.76%", bottom: "-12.5%", left: "-11.76%" }}>
            <Image source={A.imgHoloBlob} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
          </View>
        </MotionView>
        <MotionView id="13125:17790" style={{ position: "absolute", height: 179.36, alignItems: "center", justifyContent: "center", left: 37.01, top: 14, width: 106.64, flexDirection: "row" }}>
          <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [1, 0.09, 0, 0, -0.09, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
            {/* Duet Phone */}
            <View style={{ backgroundColor: "#1b1020", borderWidth: 2, borderColor: "rgba(255,255,255,0.9)", height: 172, overflow: "hidden", borderRadius: 16, boxShadow: "4px 8px 12px 0px rgba(38,0,26,0.5)", width: 92 }}>
              {/* Pane Top · Creator A */}
              <View style={{ position: "absolute", height: 80, left: 2, overflow: "hidden", borderTopLeftRadius: 12, borderTopRightRadius: 12, top: 2, width: 84 }}>
                <LinearGradient pointerEvents="none" colors={["#ffb3da", "#ed2a91"] as any} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderTopLeftRadius: 12, borderTopRightRadius: 12 }} />
                {/* Creator A */}
                <MotionView id="13125:17792" style={{ position: "absolute", height: 80, left: 0, top: 0, width: 84 }}>
                  {/* Hoodie */}
                  <View style={{ position: "absolute", backgroundColor: "#c8ff0a", borderColor: "#1b1020", borderWidth: 1.5, height: 30, left: 14, borderTopLeftRadius: 24, borderTopRightRadius: 24, top: 62, width: 56 }} />
                  {/* Head */}
                  <MotionView id="13125:17794" style={{ position: "absolute", height: 54.55, left: 18.41, top: 12, width: 47.18 }}>
                    {/* Space Bun L */}
                    <View style={{ position: "absolute", left: 0, width: 17.69, height: 17.69, top: 0 }}>
                      <Image source={A.imgSpaceBunL} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Space Bun R */}
                    <View style={{ position: "absolute", left: 29.49, width: 17.69, height: 17.69, top: 0 }}>
                      <Image source={A.imgSpaceBunR} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Hair Back */}
                    <View style={{ position: "absolute", height: 39.81, left: 2.95, top: 7.37, width: 41.28 }}>
                      <Image source={A.imgHairBack} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Face */}
                    <View style={{ position: "absolute", height: 35.39, left: 7.37, top: 16.22, width: 32.44 }}>
                      <Image source={A.imgFace1} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Bangs */}
                    <View style={{ position: "absolute", height: 9.44, left: 6.63, top: 11.79, width: 33.91 }}>
                      <View style={{ position: "absolute", top: "-7.81%", right: "-2.17%", bottom: "-7.81%", left: "-2.17%" }}>
                        <Image source={A.imgBangs} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                      </View>
                    </View>
                    {/* Pink Streak */}
                    <View style={{ position: "absolute", height: 11.8, left: 13.27, top: 13.27, width: 4.42 }}>
                      <View style={{ position: "absolute", top: "-9.37%", right: "-25%", bottom: "-9.38%", left: "-25%" }}>
                        <Image source={A.imgPinkStreak} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                      </View>
                    </View>
                    {/* Star Clip */}
                    <View style={{ position: "absolute", left: 33.91, width: 7.37, height: 7.37, top: 14.74 }}>
                      <Image source={A.imgStarClip} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Eyes */}
                    <MotionView id="13125:17802" style={{ position: "absolute", height: 8.85, left: 12.53, top: 26.54, width: 22.12 }}>
                      <Image source={A.imgEyes} resizeMode="stretch" style={FILL} />
                    </MotionView>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 14.01, width: 1.18, height: 1.18, top: 38.33 }}>
                      <Image source={A.imgFreckle} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 16.22, width: 1.18, height: 1.18, top: 39.81 }}>
                      <Image source={A.imgFreckle} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 11.79, width: 1.18, height: 1.18, top: 40.55 }}>
                      <Image source={A.imgFreckle} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 32.44, width: 1.18, height: 1.18, top: 38.33 }}>
                      <Image source={A.imgFreckle} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 30.22, width: 1.18, height: 1.18, top: 39.81 }}>
                      <Image source={A.imgFreckle} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Freckle */}
                    <View style={{ position: "absolute", left: 34.65, width: 1.18, height: 1.18, top: 40.55 }}>
                      <Image source={A.imgFreckle} resizeMode="stretch" style={FILL} />
                    </View>
                    {/* Grin */}
                    <View style={{ position: "absolute", height: 4.42, left: 18.43, top: 39.81, width: 10.32 }}>
                      <View style={{ position: "absolute", top: "-12.5%", right: "-5.36%", bottom: "-12.5%", left: "-5.36%" }}>
                        <Image source={A.imgGrin} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
                      </View>
                    </View>
                    {/* Tongue */}
                    <View style={{ position: "absolute", height: 2.21, left: 21.38, top: 42.76, width: 4.42 }}>
                      <Image source={A.imgTongue} resizeMode="stretch" style={FILL} />
                    </View>
                  </MotionView>
                </MotionView>
              </View>
              {/* Pane Bottom · Creator B */}
              <View style={{ position: "absolute", height: 80, left: 2, overflow: "hidden", borderBottomLeftRadius: 12, borderBottomRightRadius: 12, top: 84, width: 84 }}>
                <LinearGradient pointerEvents="none" colors={["#67e8f9", "#5b8cff"] as any} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }} />
                {/* Creator B */}
                <MotionView id="13125:17818" style={{ position: "absolute", height: 80, left: 0, top: 0, width: 84 }}>
                  {/* Hoodie */}
                  <View style={{ position: "absolute", backgroundColor: "#ff7a59", borderColor: "#1b1020", borderWidth: 1.5, height: 30, left: 14, borderTopLeftRadius: 24, borderTopRightRadius: 24, top: 56, width: 56 }} />
                  {/* Head B */}
                  <MotionView id="13125:17820" style={{ position: "absolute", height: 56, left: 17, top: 6, width: 50 }}>
                    <Image source={A.imgHeadB} resizeMode="stretch" style={FILL} />
                  </MotionView>
                </MotionView>
              </View>
              {/* Split Line */}
              <View style={{ position: "absolute", backgroundColor: "#ffffff", height: 2, left: 2, borderRadius: 1, top: 82, width: 84 }} />
              {/* Link Badge */}
              <MotionView id="13125:17830" style={{ position: "absolute", left: 33, width: 22, height: 22, top: 72 }}>
                <Image source={A.imgLinkBadge} resizeMode="stretch" style={FILL} />
              </MotionView>
              {/* Collab Live */}
              <View style={{ position: "absolute", backgroundColor: "rgba(0,0,0,0.45)", gap: 3, alignItems: "center", left: 37, overflow: "hidden", paddingLeft: 5, paddingRight: 6, paddingVertical: 2, borderRadius: 7, top: 6, flexDirection: "row" }}>
                {/* Live Dot */}
                <MotionView id="13125:17833" style={{ flexShrink: 0, width: 5, height: 5 }}>
                  <Image source={A.imgLiveDot} resizeMode="stretch" style={FILL} />
                </MotionView>
                <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 6.5, color: "#ffffff" }}>
                  {"COLLAB"}
                </T>
              </View>
              {/* Heart */}
              <View style={{ position: "absolute", height: 9, left: 68, top: 130, width: 11 }}>
                <Image source={A.imgHeart1} resizeMode="stretch" style={FILL} />
              </View>
            </View>
          </View>
        </MotionView>
        <MotionView id="13125:17836" style={{ position: "absolute", height: 32.84, alignItems: "center", justifyContent: "center", left: -3.82, top: 30, width: 56.36, flexDirection: "row" }}>
          <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.98, 0.17, 0, 0, -0.17, 0.98, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
            {/* Sticker Create */}
            <View style={{ backgroundColor: "#ed2a91", borderWidth: 2.5, borderColor: "#ffffff", alignItems: "flex-start", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", flexDirection: "row" }}>
              <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 10, color: "#ffffff" }}>
                {"create"}
              </T>
            </View>
          </View>
        </MotionView>
        <MotionView id="13125:17838" style={{ position: "absolute", height: 32.4, alignItems: "center", justifyContent: "center", left: 134, top: 76.35, width: 64.74, flexDirection: "row" }}>
          <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.99, -0.14, 0, 0, 0.14, 0.99, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
            {/* Sticker Connect */}
            <View style={{ backgroundColor: "#c8ff0a", borderWidth: 2.5, borderColor: "#ffffff", alignItems: "flex-start", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", flexDirection: "row" }}>
              <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, color: "#1b1020", fontSize: 10 }}>
                {"connect"}
              </T>
            </View>
          </View>
        </MotionView>
        <MotionView id="13125:17840" style={{ position: "absolute", height: 29.62, alignItems: "center", justifyContent: "center", left: -0.3, top: 150, width: 57.21, flexDirection: "row" }}>
          <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.99, 0.1, 0, 0, -0.1, 0.99, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
            {/* Sticker Collab */}
            <View style={{ backgroundColor: "#ffc21a", borderWidth: 2.5, borderColor: "#ffffff", alignItems: "flex-start", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, boxShadow: "2px 3px 0px 0px rgba(26,0,26,0.45)", flexDirection: "row" }}>
              <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, color: "#1b1020", fontSize: 10 }}>
                {"collab!"}
              </T>
            </View>
          </View>
        </MotionView>
        {/* Float Heart 1 */}
        <MotionView id="13125:17842" style={{ position: "absolute", height: 10, left: 150, top: 130, width: 12 }}>
          <Image source={A.imgFloatHeart1} resizeMode="stretch" style={FILL} />
        </MotionView>
        {/* Float Heart 2 */}
        <MotionView id="13125:17843" style={{ position: "absolute", height: 10, left: 160, top: 40, width: 12 }}>
          <Image source={A.imgFloatHeart2} resizeMode="stretch" style={FILL} />
        </MotionView>
        {/* Float Heart 3 */}
        <MotionView id="13125:17844" style={{ position: "absolute", height: 10, left: 30, top: 100, width: 12 }}>
          <Image source={A.imgFloatHeart3} resizeMode="stretch" style={FILL} />
        </MotionView>
      </View>
    </View>
    </>
  );
}
