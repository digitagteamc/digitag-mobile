import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRoleTheme } from '../theme/useRoleTheme';

export type ChecklistItem = {
    key: string;
    label: string;
    /** Why it matters, shown under the next step to do. */
    hint: string;
    done: boolean;
};

/**
 * "Your profile is 60% complete" card for the profile tab: a progress bar,
 * the next thing to do, and the full list on tap. Every open item opens the
 * profile form (onFix). Hidden once everything is done.
 */
export default function ProfileChecklist({ items, onFix }: { items: ChecklistItem[]; onFix: (key: string) => void }) {
    const [open, setOpen] = useState(false);
    // Role colour (was always Creator pink, also on Freelancer / Brand profiles).
    const theme = useRoleTheme();
    const accent = theme.primary;
    const doneCount = items.filter((i) => i.done).length;
    if (items.length === 0 || doneCount === items.length) return null;
    const pct = Math.round((doneCount / items.length) * 100);
    const next = items.find((i) => !i.done)!;

    return (
        <View
            className="mx-5 mt-4 rounded-[20px] px-4 py-4"
            style={{ backgroundColor: `${accent}14`, borderWidth: 1, borderColor: `${accent}4D` }}
        >
            <TouchableOpacity activeOpacity={0.8} onPress={() => setOpen((o) => !o)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, color: '#fff', fontSize: 14, fontFamily: 'Poppins_500Medium' }}>
                    Your profile is {pct}% complete
                </Text>
                <Text style={{ color: accent, fontSize: 12, fontFamily: 'Poppins_400Regular', marginRight: 4 }}>
                    {doneCount}/{items.length}
                </Text>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={accent} />
            </TouchableOpacity>

            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.10)', marginTop: 10, overflow: 'hidden' }}>
                <View style={{ width: `${pct}%`, height: '100%', borderRadius: 3, backgroundColor: accent }} />
            </View>

            {!open ? (
                <TouchableOpacity activeOpacity={0.8} onPress={() => onFix(next.key)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 }}>
                    <Ionicons name="arrow-forward-circle" size={20} color={accent} />
                    <View style={{ flex: 1 }}>
                        <Text style={{ color: '#fff', fontSize: 13, fontFamily: 'Poppins_500Medium' }}>Next: {next.label}</Text>
                        <Text style={{ color: '#B8B8C6', fontSize: 12, fontFamily: 'Poppins_400Regular', marginTop: 1 }}>{next.hint}</Text>
                    </View>
                </TouchableOpacity>
            ) : (
                <View style={{ marginTop: 8 }}>
                    {items.map((i) => (
                        <TouchableOpacity
                            key={i.key}
                            disabled={i.done}
                            activeOpacity={0.8}
                            onPress={() => onFix(i.key)}
                            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 }}
                        >
                            <Ionicons name={i.done ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={i.done ? '#34D399' : '#7A7A8A'} />
                            <Text style={{ flex: 1, color: i.done ? '#8E8E9A' : '#fff', fontSize: 13, fontFamily: 'Poppins_400Regular', textDecorationLine: i.done ? 'line-through' : 'none' }}>
                                {i.label}
                            </Text>
                            {!i.done && <Ionicons name="chevron-forward" size={16} color={accent} />}
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
}
