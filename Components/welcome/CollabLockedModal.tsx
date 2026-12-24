// "Send a collab request first": shown when Chat / Call is tapped on a home post card before the post's
// owner has accepted a collab. Same dark card as the app's other pop-ups (ConfirmActionModal), in the
// home tab's colours.
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { PA } from './postsAssets';
import { CREATOR_THEME, FREELANCER_THEME } from './roleTheme';

export type LockedContact = { postId: string; name: string; avatarUri: string | null; what: 'chat' | 'call' };

type Props = {
  visible: boolean;
  /** Stays set while the pop-up fades out, so its content doesn't blank. */
  contact: LockedContact | null;
  theme: 'creator' | 'freelancer';
  onViewPost: () => void;
  onDismiss: () => void;
};

export default function CollabLockedModal({ visible, contact, theme, onViewPost, onDismiss }: Props) {
  const { loginGradient, loginShadow, accent } = theme === 'freelancer' ? FREELANCER_THEME : CREATOR_THEME;
  const isChat = contact?.what !== 'call';
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessible={false} />
        <View style={styles.card} accessibilityViewIsModal>
          <LinearGradient pointerEvents="none" colors={[`${accent}2e`, `${accent}00`]} style={styles.glow} />
          <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {/* Who it is about, with what is locked */}
            <View style={styles.avatarWrap}>
              <LinearGradient colors={loginGradient} style={styles.avatarRing}>
                <Image source={contact?.avatarUri ? { uri: contact.avatarUri } : PA.defaultAvatar} resizeMode="cover" style={styles.avatar} />
              </LinearGradient>
              <View style={[styles.badge, { backgroundColor: accent }]}>
                <Ionicons name="lock-closed" size={13} color="#fff" />
              </View>
            </View>

            <Text style={styles.title} accessibilityRole="header">Send a collab request first</Text>
            <Text style={styles.message}>
              {isChat ? 'Chat with ' : 'Calls with '}
              <Text style={styles.name}>{contact?.name || 'this member'}</Text>
              {isChat ? ' unlocks' : ' unlock'} once they accept your collab request.
            </Text>

            <TouchableOpacity onPress={onViewPost} activeOpacity={0.85} accessibilityRole="button" style={[styles.primary, { boxShadow: `0px 8px 20px ${loginShadow}` }]}>
              <LinearGradient colors={loginGradient} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.primaryFill}>
                <Text style={styles.primaryText}>View post</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={onDismiss} activeOpacity={0.7} accessibilityRole="button" style={styles.secondary}>
              <Text style={styles.secondaryText}>Not now</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 400, maxHeight: '90%', backgroundColor: '#17171F', borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  glow: { position: 'absolute', left: 0, right: 0, top: 0, height: 150 },
  content: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24 },
  avatarWrap: { width: 76, height: 76, marginBottom: 18 },
  avatarRing: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 70, height: 70, borderRadius: 35, borderWidth: 3, borderColor: '#17171F', backgroundColor: '#1f1f22' },
  badge: { position: 'absolute', right: -4, bottom: -2, width: 28, height: 28, borderRadius: 14, borderWidth: 3, borderColor: '#17171F', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 19, lineHeight: 26, fontFamily: 'Poppins_700Bold', textAlign: 'center', marginBottom: 8 },
  message: { color: 'rgba(255,255,255,0.65)', fontSize: 14, lineHeight: 21, fontFamily: 'Poppins_400Regular', textAlign: 'center', marginBottom: 24 },
  name: { color: '#fff', fontFamily: 'Poppins_600SemiBold' },
  primary: { width: '100%', borderRadius: 26, marginBottom: 12 },
  primaryFill: { minHeight: 50, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  primaryText: { color: '#fff', fontSize: 16, fontFamily: 'Poppins_600SemiBold' },
  secondary: { width: '100%', minHeight: 50, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  secondaryText: { color: '#fff', fontSize: 16, fontFamily: 'Poppins_500Medium' },
});
