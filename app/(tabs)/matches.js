import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMatches } from '../../providers/MatchProvider';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    View
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import AnimatedPressable from '../../components/AnimatedPressable';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../providers/AuthProvider';

function MatchCard({ match, onPress, theme, index = 0 }) {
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
        <View className="flex-row items-center">
          <View className="w-10 h-10 rounded-xl items-center justify-center mr-3" style={{ backgroundColor: theme.accent + '15' }}>
            <FontAwesome name="trophy" size={18} color={theme.accent} />
          </View>
          <View>
            <Text className="font-black text-lg leading-tight" style={{ color: theme.text }} numberOfLines={1}>
              {match.title || 'Match Élite'}
            </Text>
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: theme.textSecondary }}>
              {match.format ?? '5 VS 5'} • {match.is_public ? 'PUBLIC' : 'PRIVÉ'}
            </Text>
          </View>
        </View>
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
          <Text className="font-black text-[10px] uppercase tracking-widest mr-2" style={{ color: theme.accent }}>Rejoindre</Text>
          <FontAwesome name="chevron-right" size={14} color={theme.accent} />
        </View>
      </View>
    </AnimatedPressable>
    </Animated.View>
  );
}

export default function MatchesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { allMatches, loadingMatches: loading, findMatchByCode } = useMatches();
  const [searchQuery, setSearchQuery] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [searchingCode, setSearchingCode] = useState(false);

  const availableMatches = allMatches.filter(m =>
    m.is_public && m.organizer_id !== user?.uid
  );

  const filtered = availableMatches.filter(m =>
    !searchQuery ||
    m.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleJoinByCode = async () => {
    const code = joinCode.trim();
    if (code.length !== 4) {
      Alert.alert('Code invalide', 'Veuillez entrer un code à 4 chiffres.');
      return;
    }
    setSearchingCode(true);
    try {
      const match = await findMatchByCode(code);
      if (!match) {
        Alert.alert('Introuvable', 'Aucun match ne correspond à ce code.');
        return;
      }
      setJoinCode('');
      router.push(`/(tabs)/match/${match.id}`);
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de rechercher ce match.');
    } finally {
      setSearchingCode(false);
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />

      <SafeAreaView style={{ backgroundColor: theme.surface }} edges={['top']}>
        <View className="px-6 pt-2 pb-4 border-b flex-row justify-between items-center" style={{ backgroundColor: theme.surface, borderBottomColor: theme.border }}>
          <View className="flex-row items-center gap-3">
            <Image source={require('../../assets/images/logoo.png')} style={{ width: 32, height: 32, resizeMode: 'contain' }} />
            <Text className="text-xl font-black uppercase tracking-tighter mt-1" style={{ color: theme.text }}>
              MATCHS <Text style={{ color: theme.success }}>.</Text>
            </Text>
          </View>
          <AnimatedPressable
            onPress={() => router.push('/(tabs)/create')}
            className="px-4 py-2 rounded-2xl"
            style={{ backgroundColor: '#237D2C' }}
          >
            <Text className="font-black text-[11px] uppercase" style={{ color: '#FFFFFF' }}>+ Créer</Text>
          </AnimatedPressable>
        </View>
      </SafeAreaView>

      <View className="flex-1">
        {/* Mes Matchs Button */}
        <View className="px-6 pt-4 pb-2">
          <AnimatedPressable
            onPress={() => router.push('/my-matches')}
            className="overflow-hidden rounded-3xl"
            scaleTo={0.98}
          >
            <LinearGradient colors={['#237D2C', '#1a5a1f']} className="px-6 py-4 flex-row items-center justify-between">
              <View>
                <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.8)' }}>Mon Espace</Text>
                <Text className="font-black text-lg" style={{ color: '#FFFFFF' }}>MES MATCHS</Text>
              </View>
              <FontAwesome name="chevron-right" size={24} color="#FFFFFF" />
            </LinearGradient>
          </AnimatedPressable>
        </View>

        {/* Rejoindre avec un code */}
        <View className="px-6 pb-2">
          <View className="rounded-3xl border p-4" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <Text className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: theme.textSecondary }}>Rejoindre avec un code</Text>
            <View className="flex-row items-center gap-3">
              <View className="flex-1 flex-row items-center rounded-2xl px-4 h-12 border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                <FontAwesome name="key" size={14} color={theme.accent} />
                <TextInput
                  className="flex-1 ml-3 text-sm font-black tracking-widest"
                  style={{ color: theme.text }}
                  placeholder="0000"
                  placeholderTextColor={theme.textSecondary}
                  value={joinCode}
                  onChangeText={(t) => setJoinCode(t.replace(/[^0-9]/g, '').slice(0, 4))}
                  keyboardType="number-pad"
                  maxLength={4}
                />
              </View>
              <AnimatedPressable
                onPress={handleJoinByCode}
                disabled={searchingCode || joinCode.length !== 4}
                className="px-5 h-12 rounded-2xl items-center justify-center"
                style={{ backgroundColor: '#237D2C', opacity: (searchingCode || joinCode.length !== 4) ? 0.5 : 1 }}
              >
                {searchingCode ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="font-black text-[11px] uppercase" style={{ color: '#FFFFFF' }}>Rejoindre</Text>
                )}
              </AnimatedPressable>
            </View>
          </View>
        </View>

        {/* Search */}
        <View className="px-6 mb-4 mt-4">
          <View className="flex-row items-center rounded-[24px] px-5 h-14 border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <TextInput
              className="flex-1 ml-4 text-xs font-bold"
              style={{ color: theme.text }}
              placeholder="Rechercher un match..."
              placeholderTextColor={theme.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={theme.accent} size="large" />
          </View>
        ) : (
          <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>

            {/* Matchs disponibles */}
            <View>
              <View className="flex-row justify-between items-end mb-4">
                <View>
                  <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: theme.textSecondary }}>Découvrir</Text>
                  <Text className="text-xl font-black" style={{ color: theme.text }}>MATCHS DISPONIBLES</Text>
                </View>
              </View>

              {filtered.length === 0 ? (
                <View className="items-center py-10 rounded-[32px] border border-dashed" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                  <FontAwesome name="trophy" size={30} color={theme.placeholder} style={{marginBottom: 16}} />
                  <Text className="text-center text-xs font-bold px-10" style={{ color: theme.textSecondary }}>
                    Aucun match disponible pour le moment.
                  </Text>
                </View>
              ) : (
                filtered.map((match, index) => (
                  <MatchCard key={match.id} match={match} theme={theme} index={index} onPress={() => router.push(`/(tabs)/match/${match.id}`)} />
                ))
              )}
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}
