import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import VerifiedBadge from '../Components/ui/VerifiedBadge';
import { useAuth } from '../context/AuthContext';
import { getBlockedUsers, unblockUser } from '../services/userService';
import { nearBottom, PAGE_SIZE, toPage, usePagedList } from '../services/usePagedList';
import { useRoleTheme } from '../theme/useRoleTheme';

export default function BlockedUsersScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const theme = useRoleTheme();
  const [busyId, setBusyId] = useState<string | null>(null);

  // 20 at a time; the rest load as the list scrolls.
  const paged = usePagedList<any>(
    async (page) => toPage(await getBlockedUsers(token!, { page, limit: PAGE_SIZE })),
    { enabled: !!token },
  );
  const blocked = paged.items;
  const setBlocked = paged.setItems;
  const loading = paged.loading;

  // Blocking is account-only — a guest reaching this screen (e.g. via
  // Settings) has nothing to show here.
  useEffect(() => {
    if (!token) router.replace('/role-selection' as any);
  }, [token, router]);

  // Refetch on every focus — unblocking someone elsewhere shouldn't leave
  // them showing here as still blocked. (The first focus is the mount, where
  // page 1 is already loading.)
  const firstFocus = useRef(true);
  useFocusEffect(useCallback(() => {
    if (firstFocus.current) { firstFocus.current = false; return; }
    if (token) paged.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]));

  const handleUnblock = async (userId: string) => {
    if (!token || busyId) return;
    setBusyId(userId);
    try {
      const res = await unblockUser(token, userId);
      if (res.success) {
        setBlocked((prev) => prev.filter((u) => u.id !== userId));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#060606]" edges={['top', 'bottom']}>
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-[#222]">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-[#1c1c1c] items-center justify-center"
        >
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white text-lg ml-4" style={{ fontFamily: 'Poppins_600SemiBold' }}>
          Blocked Accounts
        </Text>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-4 py-4"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={200}
          onScroll={(e) => { if (nearBottom(e)) paged.loadMore(); }}
        >
          {blocked.length === 0 ? (
            <Text className="text-[#8A8A99] text-center mt-10" style={{ fontFamily: 'Poppins_400Regular' }}>
              You haven&apos;t blocked anyone.
            </Text>
          ) : (
            blocked.map((user) => {
              const name = user?.name || user?.role || 'User';
              const isBusy = busyId === user.id;

              return (
                <View
                  key={user.id}
                  className="flex-row items-center gap-3 mb-3 bg-white/5 rounded-xl border border-white/10 p-3.5"
                >
                  <TouchableOpacity
                    className="flex-1 flex-row items-center gap-3"
                    activeOpacity={0.7}
                    onPress={() => router.push({ pathname: '/creator-details', params: { userId: user.id } } as any)}
                  >
                    <View className="w-12 h-12 rounded-full border items-center justify-center overflow-hidden bg-[#222]" style={{ borderColor: theme.border }}>
                      {user?.profilePicture ? (
                        <Image source={{ uri: user.profilePicture }} className="w-full h-full" resizeMode="cover" />
                      ) : (
                        <Text className="text-base font-bold" style={{ fontFamily: 'Poppins_700Bold', color: theme.primary }}>
                          {name.slice(0, 2).toUpperCase()}
                        </Text>
                      )}
                    </View>
                    <View className="flex-1 justify-center">
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text className="text-white text-[15px] font-semibold" style={{ fontFamily: 'Poppins_600SemiBold', flexShrink: 1 }} numberOfLines={1} ellipsizeMode="tail">{name}</Text>
                        <VerifiedBadge isPremium={user?.isPremium} size={13} />
                      </View>
                      <Text className="text-[#8A8A99] text-[13px] mt-[2px] capitalize" style={{ fontFamily: 'Poppins_400Regular' }}>{user?.role?.toLowerCase() || ''}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleUnblock(user.id)}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-full border border-white/15"
                    style={{ opacity: isBusy ? 0.5 : 1 }}
                  >
                    <Text className="text-white text-[13px]" style={{ fontFamily: 'Poppins_500Medium' }}>
                      {isBusy ? '...' : 'Unblock'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
          {paged.loadingMore && <ActivityIndicator style={{ marginVertical: 16 }} color={theme.primary} />}
          <View className="h-10" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
