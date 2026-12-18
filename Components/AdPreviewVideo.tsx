import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts } from '../theme/colors';

/**
 * Real-footage preview of an ad type (uploaded by TeamC in Admin → Ad Types),
 * so brands see what a strip ad / L-band / pre-roll actually looks like on air.
 * Key it by uri when the source can change — each mount owns one player.
 */
export function AdPreviewPlayer({ uri, style, autoPlay = true, muted = true, paused = false }: {
    uri: string;
    style?: StyleProp<ViewStyle>;
    autoPlay?: boolean;
    muted?: boolean;
    /** Stop playback (e.g. while the sheet fades out) without unmounting the player. */
    paused?: boolean;
}) {
    const player = useVideoPlayer({ uri, useCaching: true }, (p) => {
        p.loop = true;
        p.muted = muted;
        p.audioMixingMode = 'mixWithOthers';
        if (autoPlay) p.play();
    });
    useEffect(() => { if (paused) player.pause(); }, [paused, player]);
    return (
        <VideoView
            player={player}
            style={style}
            contentFit="contain"
            nativeControls
            fullscreenOptions={{ enable: true }}
            allowsPictureInPicture={false}
        />
    );
}

/** Full-screen "See how it looks" sheet. */
export function AdPreviewSheet({ preview, onClose }: {
    preview: { name: string; uri: string; description?: string | null } | null;
    onClose: () => void;
}) {
    const insets = useSafeAreaInsets();
    // Keep the last preview (and its player) mounted until the fade-out has finished, so the
    // native player isn't torn down mid-animation / mid-load (an iOS AVKit teardown crash).
    const [shown, setShown] = useState(preview);
    useEffect(() => {
        if (preview) { setShown(preview); return; }
        // onDismiss is iOS-only; elsewhere clear once the fade is over.
        if (Platform.OS === 'ios') return;
        const t = setTimeout(() => setShown(null), 400);
        return () => clearTimeout(t);
    }, [preview]);
    const clear = () => setShown(null);
    return (
        <Modal
            visible={!!preview}
            animationType="fade"
            transparent
            onRequestClose={onClose}
            onDismiss={clear}
            statusBarTranslucent
        >
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={[styles.sheet, { marginBottom: insets.bottom + 16 }]} onPress={() => {}}>
                    <View style={styles.head}>
                        <View style={styles.badge}>
                            <Ionicons name="videocam" size={12} color="#C4B5FD" />
                            <Text style={styles.badgeText}>Real footage</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} hitSlop={10} style={styles.close}>
                            <Ionicons name="close" size={20} color="#fff" />
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.title}>{shown?.name}</Text>
                    <Text style={styles.sub}>This is how your ad will appear on air.</Text>
                    {!!shown && (
                        <AdPreviewPlayer key={shown.uri} uri={shown.uri} muted={false} paused={!preview} style={styles.video} />
                    )}
                    {!!shown?.description && <Text style={styles.desc}>{shown.description}</Text>}
                </Pressable>
            </Pressable>
        </Modal>
    );
}

/** Small "▶ Preview" pill for cards that have a preview video. */
export function PreviewPill({ onPress, light }: { onPress: () => void; light?: boolean }) {
    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.8} hitSlop={6} style={[styles.pill, light && styles.pillLight]}>
            <Ionicons name="play" size={10} color={light ? '#15112E' : '#fff'} />
            <Text style={[styles.pillText, light && { color: '#15112E' }]}>Preview</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end', paddingHorizontal: 12 },
    sheet: { backgroundColor: '#12121C', borderRadius: 24, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 24, borderRadius: 12, backgroundColor: 'rgba(124,58,237,0.2)' },
    badgeText: { color: '#C4B5FD', fontSize: 11, fontFamily: fonts.semibold },
    close: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
    title: { color: '#fff', fontSize: 20, fontFamily: fonts.bold, marginTop: 12 },
    sub: { color: '#9A9AB0', fontSize: 13, fontFamily: fonts.regular, marginTop: 2 },
    video: { width: '100%', aspectRatio: 16 / 9, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000', marginTop: 14 },
    desc: { color: '#C9C9D6', fontSize: 13, lineHeight: 19, fontFamily: fonts.regular, marginTop: 12 },
    pill: {
        flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 8, borderRadius: 11,
        backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    },
    pillLight: { backgroundColor: 'rgba(255,255,255,0.85)', borderColor: 'transparent' },
    pillText: { color: '#fff', fontSize: 10.5, fontFamily: fonts.semibold },
});
