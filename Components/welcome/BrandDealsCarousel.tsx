// Generated from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338).
// Live: the campaign count and the two deal chips are the newest open brand requirements
// (GET /brand-requirements/open); the freelancer card shows the two most-followed freelancers.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { A } from './assets';
import { dealBrandName, dealBudget, isRecent, useBrandDeals, useTopUsers, type BrandDeal, type TopUser } from './liveData';
import { PA } from './postsAssets';
import { FILL, T, type SectionProps } from './primitives';

// Row is 764 wide in a 440 viewport: page 2 scrolls by 324 so its card sits 20pt
// from the right edge and its dots (drawn under each card) stay centred below it.
const PAGE_OFFSETS = [0, 324];

// The two deal chips: front chip = newest deal (with NEW when posted in the last 3 days), back chip = the one before.
function DealChip({ deal, colors, badge }: { deal: BrandDeal; colors: readonly [string, string]; badge: boolean }) {
  const name = dealBrandName(deal);
  return (
    <View pointerEvents="none" style={{ borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", height: 60, borderRadius: 14, width: 124, boxShadow: "0px 8px 9px rgba(0,8,20,0.35)" }}>
      <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.12)", "rgba(255, 255, 255, 0.12)"] as any} locations={[0, 1] as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14 }} />
      <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.14)", "rgba(255, 255, 255, 0.02)"] as any} locations={[0.14, 0.86] as any} start={{ x: 0.31, y: -0.31 }} end={{ x: 0.69, y: 1.31 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14 }} />
      {/* Logo */}
      <View style={{ position: "absolute", left: 9, borderRadius: 10, width: 30, height: 30, top: 14 }}>
        <LinearGradient pointerEvents="none" colors={colors as any} locations={[0.14, 0.86] as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 10 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_700Bold", left: 0, fontSize: 13, textAlign: "center", color: "#ffffff", top: 5, width: 30 }}>
          {name.charAt(0).toUpperCase()}
        </T>
      </View>
      <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 47, fontSize: 10.5, color: "#ffffff", top: 13, width: 72 }}>
        {name}
      </T>
      <T numberOfLines={1} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 47, color: "#7df0b6", fontSize: 10, top: 30, width: 72 }}>
        {dealBudget(deal)}
      </T>
      {badge && (
        <View style={{ position: "absolute", backgroundColor: "#3d9bff", alignItems: "center", left: 84, overflow: "hidden", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 100, top: 7, flexDirection: "row" }}>
          <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 7.5, color: "#ffffff", letterSpacing: 0.6 }}>
            {"NEW"}
          </T>
        </View>
      )}
    </View>
  );
}

// Freelancer avatar in the design's ring frame (outer ring image + photo).
function FreelancerAvatar({ user, ring, left }: { user?: TopUser; ring: number; left: number }) {
  return (
    <View style={{ position: "absolute", left, width: 58, height: 58, top: 33 }}>
      <View style={{ position: "absolute", left: 0, width: 58, height: 58, top: 0 }}>
        <Image source={ring} resizeMode="stretch" style={FILL} />
      </View>
      <View style={{ position: "absolute", left: 3, width: 52, height: 52, top: 3 }}>
        <Image source={user?.profilePicture ? { uri: user.profilePicture } : PA.defaultAvatar} resizeMode="cover" style={{ width: 52, height: 52, borderRadius: 26 }} />
      </View>
    </View>
  );
}

export default function BrandDealsCarousel({ onAction }: SectionProps) {
  const { data: deals, loading, canSee } = useBrandDeals(2);
  const { data: freelancers } = useTopUsers('FREELANCER', false, 2);
  const [front, back] = deals.items;
  const campaigns = !canSee
    ? 'Paid collabs from brands, in one place'
    : loading
      ? 'Loading campaigns…'
      : deals.total > 0
        ? `${deals.total} live campaign${deals.total === 1 ? '' : 's'} for you`
        : 'New campaigns will show up here';
  const pro = freelancers[0];
  const proLabel = pro ? `You  ·  ${(pro.name || 'Freelancer').split(' ')[0]}${pro.categoryNames?.[0] ? `, ${pro.categoryNames[0]}` : ''}` : 'You  ·  a Digitag pro';
  return (
    <>
    {/* Ads / Collab Carousel */}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToOffsets={PAGE_OFFSETS} decelerationRate="fast" style={{ position: "absolute", height: 198, left: 0, top: 1180, width: 440 }} contentContainerStyle={{ width: 764, height: 198 }}>
      {/* Row */}
      <View style={{ position: "absolute", height: 198, left: 0, top: 0, width: 764 }}>
        {/* Ad / Brand Deals */}
        <View style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", height: 172, left: 20, overflow: "hidden", borderRadius: 24, boxShadow: "0px 10px 24px 0px rgba(0,0,0,0.35)", top: 0, width: 356 }}>
          <LinearGradient pointerEvents="none" colors={["rgb(26, 74, 168)", "rgb(14, 42, 102)", "rgb(10, 26, 68)"] as any} locations={[0.08, 0.5, 0.85] as any} start={{ x: 0.24, y: -0.32 }} end={{ x: 0.76, y: 1.32 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24 }} />
          {/* Glow */}
          <View pointerEvents="none" style={{ position: "absolute", height: 250, left: 169, top: -91, width: 280 }}>
            <Image source={A.imgGlow13} resizeMode="stretch" style={FILL} />
          </View>
          {/* Orb */}
          <View style={{ position: "absolute", left: 215, width: 200, height: 200, top: 55 }}>
            <Image source={A.imgOrb} resizeMode="stretch" style={FILL} />
          </View>
          {/* Orb 2 */}
          <View style={{ position: "absolute", left: 249, width: 140, height: 140, top: 89 }}>
            <Image source={A.imgOrb2} resizeMode="stretch" style={FILL} />
          </View>
          {/* Tag */}
          <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", gap: 6, alignItems: "center", left: 17, overflow: "hidden", paddingLeft: 8, paddingRight: 9, paddingVertical: 3, borderRadius: 100, top: 17, flexDirection: "row" }}>
            {/* Ellipse */}
            <View style={{ flexShrink: 0, width: 5, height: 5 }}>
              <Image source={A.imgEllipse2} resizeMode="stretch" style={FILL} />
            </View>
            <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, color: "#cfe3ff", fontSize: 9, letterSpacing: 0.9 }}>
              {"FEATURED · BRAND DEALS"}
            </T>
          </View>
          <View style={{ position: "absolute", left: 17, top: 45 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_600SemiBold", fontSize: 18, color: "#ffffff", lineHeight: 23, marginBottom: 0 }}>
              {"Brands want to"}
            </T>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_600SemiBold", fontSize: 18, color: "#ffffff", lineHeight: 23 }}>
              {"work with you"}
            </T>
          </View>
          <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_400Regular", left: 17, color: "#b4c9ec", fontSize: 11, top: 95, width: 186 }}>
            {campaigns}
          </T>
          {/* CTA */}
          <Pressable onPress={() => onAction("CTA", '/brand-posts')} style={{ position: "absolute", backgroundColor: "#ffffff", gap: 6, height: 34, alignItems: "center", left: 17, overflow: "hidden", paddingLeft: 14, paddingRight: 12, borderRadius: 100, boxShadow: "0px 4px 12px 0px rgba(0,0,0,0.25)", top: 119, flexDirection: "row" }}>
            <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, color: "#0e2a66", fontSize: 12 }}>
              {"Explore deals"}
            </T>
            {/* Frame */}
            <View style={{ flexShrink: 0, width: 13, height: 13 }}>
              <Image source={A.imgFrame40} resizeMode="stretch" style={FILL} />
            </View>
          </Pressable>
          <View style={{ position: "absolute", height: 72.63, alignItems: "center", justifyContent: "center", left: 213, top: 8.04, width: 129.59, flexDirection: "row" }}>
            <View style={{ transform: [{ rotate: "-6deg" }], flexGrow: 0, flexShrink: 0 }}>
              {/* Deal (back chip): the second-newest open deal, faded */}
              {back && (
                <View style={{ opacity: 0.55 }}>
                  <DealChip deal={back} colors={["rgb(46, 230, 160)", "rgb(19, 185, 127)"]} badge={false} />
                </View>
              )}
            </View>
          </View>
          <View style={{ position: "absolute", height: 70.58, alignItems: "center", justifyContent: "center", left: 193.77, top: 73, width: 128.76, flexDirection: "row" }}>
            <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ rotate: "5deg" }] }}>
              {/* Deal (front chip): the newest open deal */}
              {front && <DealChip deal={front} colors={["rgb(255, 122, 182)", "rgb(255, 61, 139)"]} badge={isRecent(front.createdAt)} />}
            </View>
          </View>
        </View>
        {/* Ad / Freelancer Collab */}
        <View style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", height: 172, left: 388, overflow: "hidden", borderRadius: 24, boxShadow: "0px 10px 24px 0px rgba(0,0,0,0.35)", top: 0, width: 356 }}>
          <LinearGradient pointerEvents="none" colors={["rgb(19, 104, 95)", "rgb(11, 63, 58)", "rgb(8, 40, 38)"] as any} locations={[0.08, 0.5, 0.85] as any} start={{ x: 0.24, y: -0.32 }} end={{ x: 0.76, y: 1.32 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24 }} />
          {/* Glow */}
          <View pointerEvents="none" style={{ position: "absolute", height: 250, left: 169, top: -91, width: 280 }}>
            <Image source={A.imgGlow14} resizeMode="stretch" style={FILL} />
          </View>
          {/* Orb */}
          <View style={{ position: "absolute", left: 215, width: 200, height: 200, top: 55 }}>
            <Image source={A.imgOrb} resizeMode="stretch" style={FILL} />
          </View>
          {/* Orb 2 */}
          <View style={{ position: "absolute", left: 249, width: 140, height: 140, top: 89 }}>
            <Image source={A.imgOrb2} resizeMode="stretch" style={FILL} />
          </View>
          {/* Tag */}
          <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", gap: 6, alignItems: "center", left: 17, overflow: "hidden", paddingLeft: 8, paddingRight: 9, paddingVertical: 3, borderRadius: 100, top: 17, flexDirection: "row" }}>
            {/* Ellipse */}
            <View style={{ flexShrink: 0, width: 5, height: 5 }}>
              <Image source={A.imgEllipse3} resizeMode="stretch" style={FILL} />
            </View>
            <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, color: "#c8fff4", fontSize: 9, letterSpacing: 0.9 }}>
              {"FEATURED · FREELANCERS"}
            </T>
          </View>
          <View style={{ position: "absolute", left: 17, top: 45 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_600SemiBold", fontSize: 18, color: "#ffffff", lineHeight: 23, marginBottom: 0 }}>
              {"Team up with a pro."}
            </T>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Poppins_600SemiBold", fontSize: 18, color: "#ffffff", lineHeight: 23 }}>
              {"Ship content faster."}
            </T>
          </View>
          <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_400Regular", left: 17, color: "#a8dcd3", fontSize: 11, top: 95, width: 186 }}>
            {"Editors, designers & writers on Digitag"}
          </T>
          {/* CTA */}
          <Pressable onPress={() => onAction("CTA", { pathname: '/people-results', params: { title: 'Freelancers', role: 'FREELANCER' } })} style={{ position: "absolute", backgroundColor: "#ffffff", gap: 6, height: 34, alignItems: "center", left: 17, overflow: "hidden", paddingLeft: 14, paddingRight: 12, borderRadius: 100, boxShadow: "0px 4px 12px 0px rgba(0,0,0,0.25)", top: 119, flexDirection: "row" }}>
            <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, color: "#0b3f3a", fontSize: 12 }}>
              {"Find a freelancer"}
            </T>
            {/* Frame */}
            <View style={{ flexShrink: 0, width: 13, height: 13 }}>
              <Image source={A.imgFrame41} resizeMode="stretch" style={FILL} />
            </View>
          </Pressable>
          {/* Avatar: You */}
          <FreelancerAvatar ring={A.imgE} left={213} />
          {/* Avatar: the most-followed freelancer */}
          <FreelancerAvatar user={pro} ring={A.imgE2} left={271} />
          {/* Link */}
          <View style={{ position: "absolute", backgroundColor: "#ffffff", left: 258, borderRadius: 13, width: 26, height: 26, top: 49, boxShadow: "0px 3px 4px rgba(0,0,0,0.3)" }}>
            {/* Frame */}
            <View style={{ position: "absolute", left: 6, width: 14, height: 14, top: 6 }}>
              <Image source={A.imgFrame42} resizeMode="stretch" style={FILL} />
            </View>
          </View>
          {/* Reply */}
          <View style={{ position: "absolute", backgroundColor: "#2ee6c5", gap: 6, alignItems: "center", left: 217, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100, boxShadow: "0px 4px 12px 0px rgba(46,230,197,0.4)", top: 103, flexDirection: "row" }}>
            {/* Frame */}
            <View style={{ flexShrink: 0, width: 11, height: 11 }}>
              <Image source={A.imgFrame43} resizeMode="stretch" style={FILL} />
            </View>
            <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, color: "#05201c", fontSize: 10 }}>
              {"Collab ready"}
            </T>
          </View>
          <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_500Medium", left: 205, color: "#a8dcd3", fontSize: 9.5, textAlign: "center", top: 137, width: 132 }}>
            {proLabel}
          </T>
        </View>
        {/* Dots 1 */}
        <View style={{ position: "absolute", height: 5, left: 183, top: 186, width: 30 }}>
          {/* Rectangle */}
          <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.85)", height: 5, left: 0, borderRadius: 3, top: 0, width: 18 }} />
          {/* Rectangle */}
          <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.28)", left: 24, borderRadius: 3, width: 5, height: 5, top: 0 }} />
        </View>
        {/* Dots 2 */}
        <View style={{ position: "absolute", height: 5, left: 551, top: 186, width: 30 }}>
          {/* Rectangle */}
          <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.28)", left: 0, borderRadius: 3, width: 5, height: 5, top: 0 }} />
          {/* Rectangle */}
          <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.85)", height: 5, left: 11, borderRadius: 3, top: 0, width: 18 }} />
        </View>
      </View>
    </ScrollView>
    </>
  );
}
