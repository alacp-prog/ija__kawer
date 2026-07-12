import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StatusBar, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../providers/firebase';
import AnimatedPressable from '../../components/AnimatedPressable';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../providers/AuthProvider';

/**
 * Screen: StadiumsScreen
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */

 
 
export default function StadiumsScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const [stadiums, setStadiums] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'stadiums'),
      where('is_active', '==', true),
      orderBy('name', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs
        .filter(doc => !doc.id.startsWith('_'))
        .map(doc => ({ id: doc.id, ...doc.data() }));
      setStadiums(data);
      setLoading(false);
    }, (error) => {
      console.error('Stadiums error:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle="light-content" backgroundColor="#237D2C" />
      <SafeAreaView style={{ backgroundColor: '#237D2C' }} edges={['top']}>
        <View className="px-6 pt-4 pb-6 flex-row justify-between items-center border-b" style={{ backgroundColor: '#237D2C', borderBottomColor: 'rgba(255,255,255,0.1)' }}>
          <View className="flex-row items-center gap-3">
            <Image source={require('../../assets/images/logoo.png')} style={{ width: 40, height: 40, resizeMode: 'contain' }} />
            <Text className="text-3xl font-black mt-1" style={{ color: '#FFFFFF' }}>ARENAS ÉLITE</Text>
          </View>
        </View>
      </SafeAreaView>

      <View className="flex-1" style={{ backgroundColor: theme.background }}>
        {loading ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator color={theme.accent} size="large" />
          </View>
        ) : (
          <FlatList
            data={stadiums}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100, paddingTop: 20 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.duration(350).delay(Math.min(index, 8) * 60)}>
              <AnimatedPressable
                className="rounded-[32px] p-6 mb-5 border shadow-2xl"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                scaleTo={0.98}
                haptic={false}
              >
                <View className="flex-row justify-between items-start mb-4">
                  <View className="flex-1">
                    <View className="flex-row items-center mb-1">
                      <FontAwesome name="bolt" size={10} color={theme.accent} />
                      <Text className="text-[9px] font-black uppercase tracking-widest ml-1" style={{ color: theme.accent }}>{item.capacity} PLACES</Text>
                    </View>
                    <Text className="text-2xl font-black leading-tight" style={{ color: theme.text }}>{item.name}</Text>
                    <View className="flex-row items-center mt-2">
                      <View className="px-3 py-1 rounded-full flex-row items-center border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                        <FontAwesome name="map-marker" size={10} color={theme.accent} />
                        <Text className="text-[10px] font-bold ml-1 uppercase" style={{ color: theme.textSecondary }} numberOfLines={1}>{item.location}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <Text className="text-xs font-medium mb-6 leading-5" style={{ color: theme.textSecondary }} numberOfLines={3}>
                  {item.description || "Un terrain de classe mondiale optimisé pour les performances de haut niveau."}
                </Text>

                <View className="flex-row justify-between items-center pt-5 border-t" style={{ borderTopColor: theme.border }}>
                  <View>
                    <Text className="text-[9px] uppercase tracking-widest font-black" style={{ color: theme.textSecondary }}>Tarif Session</Text>
                    <Text className="font-black text-2xl" style={{ color: theme.text }}>
                      {item.price_per_hour} <Text className="text-sm" style={{ color: theme.accent }}>MAD</Text>
                    </Text>
                  </View>
                  <AnimatedPressable className="overflow-hidden rounded-2xl" scaleTo={0.95} haptic={false}>
                    <LinearGradient colors={[theme.accent, theme.accentDeep]} className="px-6 py-3 flex-row items-center">
                      <Text className="font-black text-xs uppercase mr-2" style={{ color: theme.accentContrast }}>Explorer</Text>
                      <FontAwesome name="chevron-right" size={14} color={theme.accentContrast} />
                    </LinearGradient>
                  </AnimatedPressable>
                </View>
              </AnimatedPressable>
              </Animated.View>
            )}
            ListEmptyComponent={
              <View className="items-center py-20">
                <FontAwesome name="bar-chart" size={40} color={theme.border} />
                <Text className="font-black mt-4 uppercase" style={{ color: theme.textSecondary }}>Aucune arène disponible</Text>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
}
