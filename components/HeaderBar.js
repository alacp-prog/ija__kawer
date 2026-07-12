// components/HeaderBar.js
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function HeaderBar({ theme }) {
  const router = useRouter();
  return (
    <View className="flex-row justify-between items-center mb-4" style={{ backgroundColor: theme.surface }}>
      <TouchableOpacity onPress={() => router.back()} className="p-2">
        <FontAwesome name="arrow-left" size={24} color={theme.accent} />
      </TouchableOpacity>
      <Text className="font-bold text-xl" style={{ color: theme.text }}>Admin</Text>
      <View style={{ width: 40 }} /> {/* placeholder for alignment */}
    </View>
  );
}
