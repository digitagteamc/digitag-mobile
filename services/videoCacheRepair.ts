import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * expo-video (iOS) caches each video as `<hash>.mp4` plus a `<hash>.mp4&mediaInfo` JSON that
 * lists which byte ranges are saved. If the app is killed while a video is first downloading,
 * the JSON can claim the whole file is saved while the .mp4 on disk is empty or short. The player
 * then reads that file forever and fails (AVFoundation error -12873, crossed-out play icon),
 * because expo-video never downloads it again.
 *
 * This removes such entries, so the next player using that URL downloads it fresh. An entry
 * still downloading is safe: its JSON only lists the bytes already written.
 */
let done = false;

export function repairVideoCacheOnce(): void {
    if (done || Platform.OS !== 'ios') return;
    done = true;
    try {
        const dir = new Directory(Paths.cache, 'expo-video-cache');
        if (!dir.exists) return;
        for (const entry of dir.list()) {
            if (!(entry instanceof File) || !entry.name.endsWith('&mediaInfo')) continue;
            const data = new File(dir, entry.name.slice(0, -'&mediaInfo'.length));
            let claimed = 0;
            try {
                const info = JSON.parse(entry.textSync());
                for (const [, end] of info.loadedDataRangesArr ?? []) {
                    claimed = Math.max(claimed, Number(end) || 0);
                }
            } catch {
                claimed = Number.POSITIVE_INFINITY; // unreadable metadata: treat as broken
            }
            const onDisk = data.exists ? data.size ?? 0 : 0;
            if (onDisk < claimed) {
                try { entry.delete(); } catch {}
                try { if (data.exists) data.delete(); } catch {}
            }
        }
    } catch {
        // Never block the screen over a cache check.
    }
}
