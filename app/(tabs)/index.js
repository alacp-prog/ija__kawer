import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Image, StatusBar, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import AnimatedPressable from '../../components/AnimatedPressable';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../providers/AuthProvider';

/**
 * Screen: HomeScreen
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */
export default function HomeScreen() {
  const { profile } = useAuth();
  const theme = useTheme();
  const router = useRouter();

  const userName = profile?.full_name?.split(' ')[0] ?? 'Agent';

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <SafeAreaView style={{ backgroundColor: theme.surface }} edges={['top']}>
        <View className="px-6 pt-2 pb-4 flex-row justify-between items-center" style={{ backgroundColor: theme.surface, borderBottomWidth: 1, borderBottomColor: theme.border }}>
          <View className="flex-row items-center gap-3">
            <Image
              source={require('../../assets/images/logoo.png')}
              style={{ width: 32, height: 32, resizeMode: 'contain' }}
            />
            <Text className="text-xl font-black mt-1" style={{ color: theme.text }}>
              Salut, {userName} <Text style={{ color: theme.success }}>.</Text>
            </Text>
          </View>
        </View>
      </SafeAreaView>

      {/* Body */}
      <View className="flex-1 items-center justify-center px-8 gap-6">
        {/* Quick actions */}
        <Animated.View entering={FadeInDown.duration(400).delay(80)} className="w-full">
          <AnimatedPressable
            className="w-full rounded-[28px] overflow-hidden shadow-2xl"
            onPress={() => router.push('/(tabs)/matches')}
          >
            <LinearGradient
              colors={['#237D2C', '#1a5e21']}
              className="flex-row items-center px-6 py-5 gap-4"
            >
              <View className="w-12 h-12 rounded-2xl items-center justify-center" style={{ backgroundColor: 'rgba(196,242,107,0.2)' }}>
                <FontAwesome name="calendar" size={24} color="#C4F26B" />
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Explorer
                </Text>
                <Text className="text-xl font-black" style={{ color: '#FFFFFF' }}>Voir les Matchs</Text>
              </View>
            </LinearGradient>
          </AnimatedPressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(160)} className="w-full">
          <AnimatedPressable
            className="w-full rounded-[28px] overflow-hidden shadow-2xl"
            onPress={() => router.push('/(tabs)/create')}
          >
            <LinearGradient
              colors={['#C4F26B', '#a8d855']}
              className="flex-row items-center px-6 py-5 gap-4"
            >
              <View className="w-12 h-12 rounded-2xl items-center justify-center" style={{ backgroundColor: 'rgba(19,31,0,0.15)' }}>
                <FontAwesome name="plus-circle" size={24} color="#131f00" />
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(19,31,0,0.5)' }}>
                  Organiser
                </Text>
                <Text className="text-xl font-black" style={{ color: '#131f00' }}>Créer un Match</Text>
              </View>
            </LinearGradient>
          </AnimatedPressable>
        </Animated.View>
      </View>
    </View>
  );
}
