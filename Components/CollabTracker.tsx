import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

export type TrackerCollab = {
    status: string;
    contentSubmittedAt?: string | null;
    myReview?: unknown;
};

const STEPS = ['Requested', 'Accepted', 'Content sent', 'Completed', 'Reviewed'] as const;

/** How many of the five steps are done for this collab. */
export function trackerStep(c: TrackerCollab): number {
    const completed = c.status === 'COMPLETED';
    if (completed && c.myReview) return 5;
    if (completed) return 4;
    if (c.status === 'ACCEPTED' && c.contentSubmittedAt) return 3;
    if (c.status === 'ACCEPTED') return 2;
    return 1;
}

/** Requested → Accepted → Content sent → Completed → Reviewed, as dots on a line. */
export default function CollabTracker({ collab, color }: { collab: TrackerCollab; color: string }) {
    const done = trackerStep(collab);
    return (
        <View style={{ flexDirection: 'row', marginTop: 12, alignItems: 'flex-start' }}>
            {STEPS.map((label, i) => {
                const isDone = i < done;
                const isNext = i === done;
                return (
                    <View key={label} style={{ flex: 1, alignItems: 'center' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                            <View style={{ flex: 1, height: 2, backgroundColor: i === 0 ? 'transparent' : i < done ? color : 'rgba(255,255,255,0.12)' }} />
                            <View
                                style={{
                                    width: 18,
                                    height: 18,
                                    borderRadius: 9,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: isDone ? color : 'transparent',
                                    borderWidth: isDone ? 0 : 1.5,
                                    borderColor: isNext ? color : 'rgba(255,255,255,0.25)',
                                }}
                            >
                                {isDone && <Ionicons name="checkmark" size={12} color="#fff" />}
                            </View>
                            <View style={{ flex: 1, height: 2, backgroundColor: i === STEPS.length - 1 ? 'transparent' : i < done - 1 ? color : 'rgba(255,255,255,0.12)' }} />
                        </View>
                        <Text
                            numberOfLines={2}
                            style={{
                                marginTop: 4,
                                fontSize: 10,
                                textAlign: 'center',
                                fontFamily: isNext ? 'Poppins_500Medium' : 'Poppins_400Regular',
                                color: isDone ? '#D6D6E0' : isNext ? '#fff' : '#6E6E7A',
                            }}
                        >
                            {label}
                        </Text>
                    </View>
                );
            })}
        </View>
    );
}
