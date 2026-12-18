// "Own a YouTube channel? List it" banner for the profile screens (every role and guests).
// Opens the website channel signup, same as the home carousel promo card.
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { openChannelSignup } from '../services/channelSignup';

export default function ListYourChannelBanner({ style }: { style?: ViewStyle }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={openChannelSignup} style={[styles.wrap, style]}>
      <LinearGradient colors={['#c4161c', '#7a0f14', '#2e0607']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <View style={styles.badge}>
        <Ionicons name="play" size={18} color="#fff" style={{ marginLeft: 2 }} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Own a YouTube channel?</Text>
        <Text style={styles.sub}>List it on DigiTag and get paid brand ads</Text>
      </View>
      <View style={styles.cta}>
        <Text style={styles.ctaText}>List it</Text>
        <Ionicons name="chevron-forward" size={13} color="#7a0f14" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  badge: { width: 44, height: 32, borderRadius: 10, backgroundColor: '#ff0033', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 15, fontFamily: 'Poppins_600SemiBold' },
  sub: { color: '#f5c4c4', fontSize: 11.5, fontFamily: 'Poppins_400Regular', marginTop: 1 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#fff', borderRadius: 100, paddingLeft: 12, paddingRight: 8, paddingVertical: 6 },
  ctaText: { color: '#7a0f14', fontSize: 12, fontFamily: 'Poppins_600SemiBold' },
});
