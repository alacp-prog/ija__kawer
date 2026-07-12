import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import {
  FlatList,
  Image,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';

function MatchPin({ match, onPress, theme }) {
  return (
    <TouchableOpacity
      className="flex-row items-center rounded-2xl p-4 mb-3 border"
      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
      onPress={onPress}
    >
      <View className="w-12 h-12 rounded-xl items-center justify-center mr-4" style={{ backgroundColor: theme.accent + '20' }}>
        <Text className="text-2xl">⚽</Text>
      </View>
      <View className="flex-1">
        <Text className="font-bold text-base" style={{ color: theme.text }} numberOfLines={1}>
          {match.title || 'Match Amical'}
        </Text>
        <View className="flex-row items-center mt-1">
          <FontAwesome name="map-marker" size={12} color={theme.accent} />
          <Text className="text-sm ml-1" style={{ color: theme.textSecondary }} numberOfLines={1}>
            {match.location}
          </Text>
        </View>
        <Text className="text-[10px] uppercase font-bold mt-1" style={{ color: theme.textSecondary }}>
          {match.format || '5v5'} · {match.current_players ?? 0}/{match.max_players || 10} joueurs
        </Text>
      </View>
      <View className="rounded-full px-3 py-1" style={{ backgroundColor: theme.accent + '20' }}>
        <Text className="text-xs font-black uppercase tracking-tighter" style={{ color: theme.accent }}>
          {match.is_public ? 'Public' : 'Privé'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function MapScreen() {
  const router = useRouter();
  const theme = useTheme();
  const matches = [];

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle="light-content" backgroundColor="#237D2C" />
      <SafeAreaView style={{ backgroundColor: '#237D2C' }}>
        {/* Header */}
        <View className="px-6 pt-2 pb-4 flex-row justify-between items-center border-b" style={{ backgroundColor: '#237D2C', borderBottomColor: 'rgba(255,255,255,0.1)' }}>
          <View className="flex-row items-center gap-3">
            <Image source={require('../../assets/images/logoo.png')} style={{ width: 40, height: 40, resizeMode: 'contain' }} />
            <Text className="text-3xl font-black uppercase tracking-tighter" style={{ color: '#FFFFFF' }}>DÉCOUVRIR</Text>
          </View>
          <View className="flex-row items-center gap-3">
            <TouchableOpacity
              className="w-10 h-10 rounded-xl items-center justify-center border"
              style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)' }}
            >
              <FontAwesome name="filter" size={20} color="#C4F26B" />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
      <View className="flex-1">

        {/* Map placeholder */}
        <View className="mx-6 mt-6 mb-4 h-52 rounded-[32px] border items-center justify-center overflow-hidden" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
          <View className="absolute inset-0" style={{ backgroundColor: theme.isDark ? '#0d3320' : '#f0f9f1' }} />
          {/* Simulated map grid lines */}
          {[...Array(6)].map((_, i) => (
            <View
              key={`h${i}`}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: (i + 1) * 35,
                height: 1,
                backgroundColor: theme.accent + '15',
              }}
            />
          ))}
          {[...Array(6)].map((_, i) => (
            <View
              key={`v${i}`}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: (i + 1) * 60,
                width: 1,
                backgroundColor: theme.accent + '15',
              }}
            />
          ))}
          <View className="items-center bg-transparent">
            <View className="w-16 h-16 rounded-full items-center justify-center mb-2 shadow-2xl" style={{ backgroundColor: theme.accent }}>
              <FontAwesome name="map-marker" size={32} color={theme.accentContrast} />
            </View>
            <Text className="text-base font-black uppercase tracking-widest" style={{ color: theme.text }}>
              LIVE TACTICAL MAP
            </Text>
            <Text className="text-[10px] uppercase font-bold mt-1" style={{ color: theme.textSecondary }}>
              Interactive deployment — Coming soon
            </Text>
          </View>
        </View>

        {/* Match list */}
        <View className="px-6 flex-1 pt-4">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-black uppercase" style={{ color: theme.text }}>
              MATCHS DISPONIBLES (0)
            </Text>
          </View>

          <View className="items-center py-12">
            <Text className="text-4xl mb-4">🗺️</Text>
            <Text className="text-xl font-black uppercase" style={{ color: theme.text }}>
              TERRAIN VIDE
            </Text>
            <Text className="text-center text-sm mt-1" style={{ color: theme.textSecondary }}>
              Service indisponible
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
