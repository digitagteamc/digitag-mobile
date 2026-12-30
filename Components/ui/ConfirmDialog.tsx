// App-wide confirm pop-up in DigiTag's dark card style, used instead of the system Alert for
// "Are you sure?" questions (cancel request, delete post, mark as completed …).
//
//   if (await confirmDialog({ title: 'Delete post?', message: '…', confirmLabel: 'Delete', tone: 'danger' })) { … }
//
// <ConfirmDialogHost /> is mounted once in app/_layout.tsx; confirmDialog() resolves true when the
// person confirms and false when they cancel or close it.
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type ConfirmTone = 'danger' | 'success' | 'primary';

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  /** null hides the second button (a plain notice with one OK). */
  cancelLabel?: string | null;
  /** danger = red (delete, cancel, remove), success = green (complete, hire), primary = neutral. */
  tone?: ConfirmTone;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

let show: ((p: Pending) => void) | null = null;
const queue: Pending[] = [];

/** Asks the question in the custom pop-up. Falls back to "not confirmed" if no host is mounted. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const p = { ...options, resolve };
    if (show) show(p);
    else queue.push(p);
  });
}

const TONES: Record<ConfirmTone, { color: string; soft: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  danger: { color: '#E5484D', soft: 'rgba(229,72,77,0.12)', icon: 'alert-circle-outline' },
  success: { color: '#10B981', soft: 'rgba(16,185,129,0.12)', icon: 'checkmark-done' },
  primary: { color: '#8B5CF6', soft: 'rgba(139,92,246,0.12)', icon: 'help-circle-outline' },
};

/** A one-button notice in the app's own pop-up (instead of the system Alert). */
export function noticeDialog(title: string, message?: string, tone: ConfirmTone = 'primary', icon?: ConfirmOptions['icon']): Promise<boolean> {
  return confirmDialog({ title, message, tone, icon: icon ?? (tone === 'primary' ? 'information-circle-outline' : undefined), confirmLabel: 'OK', cancelLabel: null });
}

export function ConfirmDialogHost() {
  const [current, setCurrent] = useState<Pending | null>(null);

  useEffect(() => {
    show = (p) => setCurrent((cur) => {
      if (cur) { queue.push(p); return cur; }
      return p;
    });
    if (queue.length) setCurrent(queue.shift()!);
    return () => { show = null; };
  }, []);

  const finish = (ok: boolean) => {
    if (!current) return;
    current.resolve(ok);
    setCurrent(queue.shift() ?? null);
  };

  const tone = TONES[current?.tone ?? 'primary'];
  return (
    <Modal visible={!!current} transparent animationType="fade" onRequestClose={() => finish(false)} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => finish(false)} />
        {current && (
          <View style={styles.card}>
            <View style={[styles.iconRing, { backgroundColor: tone.soft, borderColor: `${tone.color}66` }]}>
              <Ionicons name={current.icon ?? tone.icon} size={30} color={tone.color} />
            </View>
            <Text style={styles.title}>{current.title}</Text>
            {!!current.message && <Text style={styles.message}>{current.message}</Text>}
            <View style={styles.row}>
              {current.cancelLabel !== null && (
                <TouchableOpacity onPress={() => finish(false)} style={[styles.btn, styles.cancel]} activeOpacity={0.8}>
                  <Text style={styles.cancelText}>{current.cancelLabel ?? 'Cancel'}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => finish(true)} style={[styles.btn, { backgroundColor: tone.color }]} activeOpacity={0.85}>
                <Text style={styles.confirmText} numberOfLines={1} adjustsFontSizeToFit>{current.confirmLabel ?? 'OK'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#151518', borderRadius: 24, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 20, borderWidth: 1, borderColor: '#2A2A2A', alignItems: 'center' },
  iconRing: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 18, fontFamily: 'Poppins_600SemiBold', marginTop: 16, textAlign: 'center' },
  message: { color: '#A0A0AE', fontSize: 13, fontFamily: 'Poppins_400Regular', marginTop: 8, textAlign: 'center', lineHeight: 20 },
  row: { flexDirection: 'row', gap: 10, marginTop: 22, alignSelf: 'stretch' },
  btn: { flex: 1, paddingVertical: 13, borderRadius: 99, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  cancel: { borderWidth: 1, borderColor: '#2A2A2A' },
  cancelText: { color: '#C9C9D6', fontSize: 14, fontFamily: 'Poppins_500Medium' },
  confirmText: { color: '#fff', fontSize: 14, fontFamily: 'Poppins_600SemiBold' },
});
