// Free-text city field with place suggestions as you type (OpenStreetMap search, same as
// create-post and the signup forms). Picking a suggestion fills the field; typing anything
// else is still allowed.
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useLocationSuggestions } from '../../hooks/useLocationSuggestions';

type Props = {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  placeholderTextColor?: string;
  inputStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  accent?: string;
  maxLength?: number;
  /** Shorten "Hyderabad, Telangana, India" to "Hyderabad" when picked. */
  cityOnly?: boolean;
};

export default function CityInput({ value, onChangeText, placeholder = 'e.g. Hyderabad', placeholderTextColor = '#6E6E7A', inputStyle, style, accent = '#8B5CF6', maxLength = 120, cityOnly = false }: Props) {
  const [open, setOpen] = useState(false);
  const { suggestions, loading } = useLocationSuggestions(open ? value : '');

  return (
    <View style={style}>
      <View>
        <TextInput
          value={value}
          onChangeText={(v) => { onChangeText(v); setOpen(true); }}
          onFocus={() => setOpen(true)}
          // Let a tap on a suggestion land before the list closes.
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          maxLength={maxLength}
          placeholder={placeholder}
          placeholderTextColor={placeholderTextColor}
          autoCorrect={false}
          style={inputStyle}
        />
        {open && loading && <ActivityIndicator size="small" color={accent} style={styles.spinner} />}
      </View>
      {open && suggestions.length > 0 && (
        <View style={styles.list}>
          {suggestions.map((s, i) => (
            <TouchableOpacity
              key={s.id}
              style={[styles.item, i > 0 && styles.divider]}
              onPress={() => { onChangeText(cityOnly ? s.label.split(',')[0].trim() : s.label); setOpen(false); }}
            >
              <Ionicons name="location-outline" size={16} color={accent} />
              <Text style={styles.itemText} numberOfLines={1}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spinner: { position: 'absolute', right: 14, top: 0, bottom: 0 },
  list: { marginTop: 6, borderRadius: 12, borderWidth: 1, borderColor: '#2A2A2A', backgroundColor: '#17171C', overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: '#24242A' },
  itemText: { flex: 1, color: '#E6E6EE', fontSize: 13, fontFamily: 'Poppins_400Regular' },
});
