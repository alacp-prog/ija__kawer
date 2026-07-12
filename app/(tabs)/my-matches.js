import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { ActivityIndicator, ScrollView, StatusBar, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import AnimatedPressable from '../../components/AnimatedPressable';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../providers/AuthProvider';
import { useMatches } from '../../providers/MatchProvider';

function MyMatchCard({ match, isOrganizer, onPress, theme, index = 0 }) {
  const date = match.scheduled_at?.toDate ? match.scheduled_at.toDate() : new Date(match.scheduled_at);
  const dateStr = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return (
    <Animated.View entering={FadeInDown.duration(350).delay(Math.min(index, 8) * 60)}>
    <AnimatedPressable
      className="rounded-[32px] p-5 mb-4 border shadow-2xl"
      onPress={onPress}
      scaleTo={0.98}
      haptic={false}
      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
    >
      <View className="flex-row justify-between items-center mb-4">
        <View className="flex-row items-center flex-1">
          <View className="w-10 h-10 rounded-xl items-center justify-center mr-3" style={{ backgroundColor: theme.accent + '15' }}>
            <FontAwesome name="trophy" size={18} color={theme.accent} />
          </View>
          <View className="flex-1">
            <Text className="font-black text-lg leading-tight" style={{ color: theme.text }} numberOfLines={1}>
              {match.title || 'Match Élite'}
            </Text>
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: theme.textSecondary }}>
              {match.format ?? '5 VS 5'} • {isOrganizer ? 'ORGANISATEUR' : 'PARTICIPANT'}
            </Text>
          </View>
        </View>
        {isOrganizer && (
          <View className="bg-yellow-500/10 px-2 py-1 rounded-lg border border-yellow-500/20">
            <Text className="text-yellow-500 text-[8px] font-black uppercase">ORGA</Text>
          </View>
        )}
      </View>

      <View className="rounded-2xl p-4 gap-3" style={{ backgroundColor: theme.background }}>
        {match.location && (
          <View className="flex-row items-center">
            <FontAwesome name="map-marker" size={12} color={theme.accent} />
            <Text className="text-xs ml-2 font-bold" style={{ color: theme.textSecondary }} numberOfLines={1}>
              {match.location}
            </Text>
          </View>
        )}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <FontAwesome name="calendar" size={12} color={theme.accent} />
            <Text className="text-xs ml-2 font-bold" style={{ color: theme.textSecondary }}>{dateStr}</Text>
          </View>
          <View className="flex-row items-center">
            <FontAwesome name="clock-o" size={12} color={theme.accent} />
            <Text className="text-xs ml-2 font-bold" style={{ color: theme.textSecondary }}>{timeStr}</Text>
          </View>
        </View>
      </View>

      <View className="mt-4 flex-row justify-between items-center px-1">
        <View className="flex-row items-center">
          <FontAwesome name="users" size={14} color={theme.accent} />
          <Text className="font-black text-xs ml-2 uppercase" style={{ color: theme.text }}>
            {match.current_count ?? 0} / {match.max_players} <Text style={{ color: theme.textSecondary }}>Joueurs</Text>
          </Text>
        </View>
        <View className="flex-row items-center">
          <Text className="font-black text-[10px] uppercase tracking-widest mr-2" style={{ color: theme.accent }}>Voir</Text>
          <FontAwesome name="chevron-right" size={14} color={theme.accent} />
        </View>
      </View>
    </AnimatedPressable>
    </Animated.View>
  );
}

export default function MyMatchesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { myMatches, loadingMatches: loading } = useMatches();

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />

      <SafeAreaView style={{ backgroundColor: theme.surface }} edges={['top']}>
        <View className="px-6 pt-2 pb-4 flex-row justify-between items-center" style={{ backgroundColor: theme.surface, borderBottomWidth: 1, borderBottomColor: theme.border }}>
          <AnimatedPressable className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: '#237D2C' }} onPress={() => router.push('/(tabs)/matches')} scaleTo={0.9} haptic={false}>
            <FontAwesome name="chevron-left" size={20} color="#FFFFFF" />
          </AnimatedPressable>
          <Text className="text-l font-black uppercase italic tracking-tighter" style={{ color: theme.text }}>MES MATCHS</Text>
          <View className="w-10 h-10" />
        </View>
      </SafeAreaView>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={theme.accent} size="large" />
        </View>
      ) : (
        <ScrollView className="flex-1" contentContainerStyle={{ padding: 24, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          {myMatches.length === 0 ? (
            <View className="items-center py-10 rounded-[32px] border border-dashed" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
              <FontAwesome name="calendar" size={30} color={theme.placeholder} style={{ marginBottom: 16 }} />
              <Text className="text-center text-xs font-bold px-10" style={{ color: theme.textSecondary }}>
                Vous ne participez à aucun match pour le moment.
              </Text>
            </View>
          ) : (
            myMatches.map((match, index) => (
              <MyMatchCard
                key={match.id}
                match={match}
                theme={theme}
                index={index}
                isOrganizer={match.organizer_id === user?.uid}
                onPress={() => router.push(`/(tabs)/match/${match.id}`)}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}
