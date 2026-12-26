import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MatchCard from '../Components/matches/MatchCard';
import { useSmartMatches } from '../Components/matches/useSmartMatches';
import { useAuth } from '../context/AuthContext';
import { companyAccent, isCompanyRole } from '../services/roles';

const ACCENT: Record<string, string> = { CREATOR: '#F02C8C', FREELANCER: '#FF7A18' };

/** Smart Match: all of today's matches (up to 20), from the home "See all". */
export default function MatchesScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const role = (userRole || '').toUpperCase();
    const isCompany = isCompanyRole(role);
    const accent = isCompany ? companyAccent(role) : ACCENT[role] || '#F02C8C';
    const { width } = useWindowDimensions();
    const { items, hasCampaigns, loaded, states, onAction } = useSmartMatches(token, 20);

    return (
        <SafeAreaView className="flex-1 bg-[#060606]" edges={['top', 'bottom']}>
            <View className="flex-row items-center px-4 py-3 border-b border-[#222]">
                <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full bg-[#1c1c1c] items-center justify-center">
                    <Ionicons name="arrow-back" size={20} color="#fff" />
                </TouchableOpacity>
                <View style={{ marginLeft: 14 }}>
                    <Text className="text-white text-lg" style={{ fontFamily: 'Poppins_600SemiBold' }}>Today's matches</Text>
                    <Text style={{ color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>Updated daily · tap ✕ to hide one</Text>
                </View>
            </View>

            {!loaded ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color={accent} />
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
                    {isCompany && hasCampaigns === false && (
                        <TouchableOpacity
                            onPress={() => router.push('/Brand-Create-Campaign' as any)}
                            activeOpacity={0.8}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: accent }}
                        >
                            <Ionicons name="megaphone-outline" size={22} color={accent} />
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: '#fff', fontSize: 14, fontFamily: 'Poppins_600SemiBold' }}>Post a campaign for better matches</Text>
                                <Text style={{ color: '#A0A0AE', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>We'll match people to it daily, with a one-tap invite.</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={accent} />
                        </TouchableOpacity>
                    )}
                    {items.length === 0 ? (
                        <Text style={{ color: '#8A8A99', textAlign: 'center', marginTop: 40, fontFamily: 'Poppins_400Regular' }}>
                            No matches today. Complete your profile and check back tomorrow.
                        </Text>
                    ) : (
                        items.map((item) => (
                            <MatchCard key={item.id} item={item} width={width - 32} accent={accent} state={states[item.id]} onAction={(a) => onAction(item, a)} />
                        ))
                    )}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}
