// components/MatchCard.js
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome } from '@expo/vector-icons';
import { STRINGS } from '../constants/strings';

export default function MatchCard({ match, theme, onPress }) {
  const { title, location, stadium, scheduled_at, time, max_players } = match;
  return (
    <TouchableOpacity onPress={onPress} className="mb-6">
      <LinearGradient colors={[theme.surface, theme.surfaceDeep]} style={{ borderRadius: 12, padding: 2 }}>
        <View className="bg-white dark:bg-black rounded-3xl p-5" style={{ backgroundColor: theme.surface }}>
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <View>
              <Text className="font-black text-[9px] uppercase tracking-widest" style={{ color: theme.accent }}>
                {STRINGS.NEW_FIXTURE}
              </Text>
              <Text className="font-black text-3xl" style={{ color: theme.text }}>{title}</Text>
            </View>
            <TouchableOpacity onPress={() => {}} className="w-10 h-10 rounded-xl items-center justify-center border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
              <Text style={{ color: theme.accent }}>⋮</Text>
            </TouchableOpacity>
          </View>
          {/* Body */}
          <View className="flex-row mb-4">
            <View className="flex-1 mr-2">
              <Text className="font-bold text-xs uppercase" style={{ color: theme.textSecondary }}>Venue</Text>
              <Text className="font-black text-sm" style={{ color: theme.text }}>{location}</Text>
            </View>
            <View className="flex-1 mr-2">
              <Text className="font-bold text-xs uppercase" style={{ color: theme.textSecondary }}>Stadium</Text>
              <Text className="font-black text-sm" style={{ color: theme.text }}>{stadium?.name}</Text>
            </View>
            <View className="flex-1">
              <Text className="font-bold text-xs uppercase" style={{ color: theme.textSecondary }}>Date</Text>
              <Text className="font-black text-sm" style={{ color: theme.text }}>{scheduled_at?.toDate?.()?.toLocaleDateString()}</Text>
            </View>
          </View>
          {/* Footer */}
          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center">
              <FontAwesome name="clock-o" size={16} color={theme.accent} />
              <Text className="ml-1 font-medium" style={{ color: theme.text }}>{time}</Text>
            </View>
            <View className="flex-row items-center">
              <FontAwesome name="trophy" size={16} color={theme.accent} />
              <Text className="ml-1 font-medium" style={{ color: theme.text }}>{max_players}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}
