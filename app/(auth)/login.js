import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StatusBar,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import AnimatedPressable from '../../components/AnimatedPressable';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../providers/AuthProvider';

export default function Login() {
  const router = useRouter();
  const theme = useTheme();
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const cardOuterColor = theme.isDark ? '#0f1f14' : '#FFFFFF';
  const cardMiddleColor = '#237D2C';
  const cardInnerColor = theme.isDark ? '#172735' : '#FFFFFF';

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const success = await signInWithGoogle();
      if (success) {
        router.replace('/(tabs)');
      }
    } catch (error) {
      console.log(error);
      Alert.alert('Connexion impossible', 'Une erreur est survenue lors de la connexion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: '#237D2C' }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <LinearGradient colors={['#237D2C', '#1f7027', '#185921']} className="absolute inset-0" />

      <SafeAreaView className="flex-1 px-4" style={{ paddingBottom: 20 }}>
        <Animated.View entering={FadeIn.duration(450)} className="flex-1 rounded-[46px] p-2.5" style={{ backgroundColor: cardOuterColor }}>
          <View className="flex-1 rounded-[44px] p-2.5" style={{ backgroundColor: cardMiddleColor }}>
            <View className="flex-1 rounded-[42px] p-10 shadow-2xl" style={{ backgroundColor: cardInnerColor }}>

              {/* Header / Brand */}
              <Animated.View entering={FadeInDown.duration(500).delay(100)} className="items-center justify-center pt-4 pb-6">
                <View className="relative">
                  <View className="absolute -inset-4 rounded-full blur-3xl opacity-20" style={{ backgroundColor: theme.accent }} />
                  <Image
                    source={require('../../assets/images/logoo.png')}
                    className="w-24 h-24"
                    style={{ resizeMode: 'contain', tintColor: theme.isDark ? undefined : theme.accent }}
                    accessibilityLabel="Ija Kawer logo"
                  />
                </View>
                <Text className="font-black text-3xl mt-3 tracking-tighter" style={{ color: theme.text }}>
                  IJA<Text style={{ color: theme.accent }}>KAWER</Text>
                </Text>
                <Text className="font-bold text-[10px] uppercase tracking-[4px] mt-1" style={{ color: theme.textSecondary }}>Elite Football Platform</Text>
              </Animated.View>

              {/* Divider */}
              <View className="h-[1px]" style={{ backgroundColor: theme.border }} />

              <View className="py-6">
                <Text className="text-2xl font-black mb-1" style={{ color: theme.text }}>Connexion</Text>
                <Text className="font-medium" style={{ color: theme.textSecondary }}>Bon retour parmi nous !</Text>
              </View>

              {/* Social Login */}
              <View className="items-center">
                <AnimatedPressable
                  className="w-full max-w-[360px] overflow-hidden rounded-[30px] border-2 shadow-2xl"
                  style={{ backgroundColor: theme.background, borderColor: theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(35, 125, 44, 0.22)' }}
                  onPress={handleGoogleLogin}
                  disabled={loading}
                  scaleTo={0.97}
                  accessibilityRole="button"
                  accessibilityLabel="Continuer avec Google"
                  accessibilityState={{ disabled: loading, busy: loading }}
                >
                  <LinearGradient
                    colors={theme.isDark ? ['rgba(23, 39, 53, 0.98)', 'rgba(11, 22, 33, 0.98)'] : ['#FFFFFF', '#F4FBF5']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="h-[72px] px-5 flex-row items-center justify-between"
                  >
                    {loading ? (
                      <ActivityIndicator color={theme.text} />
                    ) : (
                      <>
                        <View className="w-12 h-12 rounded-2xl items-center justify-center border" style={{ backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF', borderColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(35, 125, 44, 0.18)' }}>
                          <FontAwesome name="google" size={23} color="#EA4335" />
                        </View>
                        <View className="flex-1 px-4 items-start">
                          <Text className="font-black text-[14px] uppercase tracking-[2px]" style={{ color: theme.text }}>
                            continuer avec GOOGLE
                          </Text>
                          <Text className="mt-0.5 text-[10px] font-semibold" style={{ color: theme.textSecondary }}>
                            Connexion rapide et sécurisée
                          </Text>
                        </View>
                        <View className="w-8 h-8 rounded-full items-center justify-center" style={{ backgroundColor: theme.accent + '18' }}>
                          <Text className="font-black text-[15px]" style={{ color: theme.accent }}>›</Text>
                        </View>
                      </>
                    )}
                  </LinearGradient>
                </AnimatedPressable>
              </View>

            </View>
          </View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}
