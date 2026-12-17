import { useAuth } from '@/context/AuthContext';
import { isCompanyRole } from '@/services/roles';
import { Redirect } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function BrandsScreen() {
  const { isGuest, userRole } = useAuth();

  if (isGuest) return <Redirect href="/login" />;
  if (isCompanyRole(userRole)) return <Redirect href="/welcome" />;

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Brands Directory</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1e', justifyContent: 'center', alignItems: 'center' },
  text: { color: '#fff', fontSize: 24, fontWeight: 'bold' }
});