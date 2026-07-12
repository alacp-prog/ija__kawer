// components/EmptyState.js
import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome } from '@expo/vector-icons';

export default function EmptyState({ theme, message = 'Aucun résultat trouvé' }) {
  return (
    <View className="flex-1 justify-center items-center" style={{ backgroundColor: theme.background }}>
      <LinearGradient
        colors={[theme.accent, theme.accentDeep]}
        style={{ width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
        <FontAwesome name="times" size={40} color={theme.accentContrast} />
      </LinearGradient>
      <Text className="text-xl font-bold" style={{ color: theme.textSecondary }}>
        {message}
      </Text>
    </View>
  );
}
