import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '../../providers/firebase';
import { useAuth } from '../../providers/AuthProvider';

function AdminCard({ icon, title, subtitle, href, isWide, theme }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      onPress={() => router.push(href)}
      className={`rounded-[32px] p-6 border ${isWide ? 'flex-1' : ''}`}
      style={{ minHeight: isWide ? 180 : 120, backgroundColor: theme.surface, borderColor: theme.border }}
    >
      <View className="w-12 h-12 rounded-2xl items-center justify-center mb-6 border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
        <FontAwesome name={icon} size={24} color={theme.accent} />
      </View>
      <View>
        <Text className="font-black text-[10px] tracking-[2px] uppercase mb-1" style={{ color: theme.accent }}>{title}</Text>
        <Text className="font-bold text-lg leading-6" style={{ color: theme.text }}>{subtitle}</Text>
      </View>
      <View className="absolute bottom-6 right-6">
        <FontAwesome name="chevron-right" size={16} color={theme.accent} style={{ opacity: 0.3 }} />
      </View>
    </TouchableOpacity>
  );
}

function AlertItem({ title, time, type, theme }) {
  return (
    <View className="flex-row items-center justify-between p-4 rounded-2xl border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
      <View className="flex-row items-center">
        <View className="w-2 h-2 rounded-full mr-3" style={{ backgroundColor: type === 'warning' ? theme.warning : type === 'success' ? theme.success : theme.info }} />
        <Text className="font-bold text-xs" style={{ color: theme.text }}>{title}</Text>
      </View>
      <Text className="text-[10px] font-black uppercase" style={{ color: theme.textSecondary }}>{time}</Text>
    </View>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const theme = useTheme();
  const { logout } = useAuth();
  const [stats, setStats] = useState({ users: 0, matches: 0, stadiums: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const usersSnap = await getCountFromServer(collection(db, 'users'));
      const matchesSnap = await getCountFromServer(collection(db, 'matches'));
      const stadiumsSnap = await getCountFromServer(collection(db, 'stadiums'));

      setStats({
        users: usersSnap.data().count - 1, // minus _schema
        matches: matchesSnap.data().count - 1,
        stadiums: stadiumsSnap.data().count - 1,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/(auth)/login');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de se déconnecter.');
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />

      {/* Premium Custom Header */}
      <View className="px-6 pt-14 pb-6 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <View className="w-10 h-10 rounded-xl items-center justify-center border mr-4" style={{ backgroundColor: theme.accentMuted, borderColor: theme.border }}>
            <FontAwesome name="shield" size={20} color={theme.accent} />
          </View>
          <View>
            <Text className="text-[10px] font-black uppercase tracking-[2px]" style={{ color: theme.accent }}>Admin Suite</Text>
            <Text className="text-xl font-bold" style={{ color: theme.text }}>Ija Kawer Platform</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={handleLogout}
          className="w-10 h-10 rounded-xl items-center justify-center border"
          style={{ backgroundColor: theme.red + '05', borderColor: theme.red + '20' }}
        >
          <FontAwesome name="sign-out" size={20} color={theme.red} style={{ opacity: 0.8 }} />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Neon Hero Section */}
        <View className="mb-8 rounded-[40px] overflow-hidden shadow-2xl border" style={{ shadowColor: theme.accent, borderColor: theme.accent + '30' }}>
          <LinearGradient
            colors={[theme.accent, theme.accentDeep]}
            className="p-8"
          >
            <View className="flex-row justify-between items-start mb-6">
              <View className="px-3 py-1 rounded-full border" style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)' }}>
                <Text className="font-black text-[9px] uppercase tracking-widest" style={{ color: theme.accentContrast }}>
                  System Status: Active
                </Text>
              </View>
              <FontAwesome name="bar-chart" size={20} color={theme.accentContrast} style={{ opacity: 0.5 }} />
            </View>

            <Text className="font-black text-4xl mb-2" style={{ color: theme.accentContrast }}>
              Global Ecosystem
            </Text>

            <View className="flex-row items-baseline mb-4">
              <Text className="font-black text-6xl" style={{ color: theme.accentContrast }}>{Math.max(stats.users, 0)}</Text>
              <Text className="font-bold text-lg ml-2 opacity-60" style={{ color: theme.accentContrast }}>Verified Athletes</Text>
            </View>

            <View className="flex-row gap-2">
              <View className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(0,0,0,0.1)' }}>
                <View className="h-full w-[70%]" style={{ backgroundColor: theme.accentContrast }} />
              </View>
              <View className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: 'rgba(0,0,0,0.1)' }} />
              <View className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: 'rgba(0,0,0,0.1)' }} />
            </View>
          </LinearGradient>
        </View>

        {/* Bento Grid Management */}
        <Text className="text-[10px] font-black uppercase tracking-[3px] mb-6 opacity-60" style={{ color: theme.textSecondary }}>Management Hub</Text>

        <View className="flex-row gap-4 mb-8">
          <AdminCard
            icon="users"
            title="SQUAD"
            subtitle={`${Math.max(stats.users, 0)} Athletes`}
            href="/(admin)/users"
            isWide
            theme={theme}
          />
          <View className="gap-4 flex-1">
            <AdminCard
              icon="calendar"
              title="FIXTURES"
              subtitle={`${Math.max(stats.matches, 0)} Live`}
              href="/(admin)/matches"
              theme={theme}
            />
            <AdminCard
              icon="map-marker"
              title="VENUES"
              subtitle={`${Math.max(stats.stadiums, 0)} Stades`}
              href="/(admin)/stadiums"
              theme={theme}
            />
          </View>
        </View>

        {/* Live Activity Heatmap */}
        <View className="rounded-[32px] p-6 mb-8 border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
          <View className="flex-row justify-between items-center mb-6">
            <Text className="font-bold text-lg" style={{ color: theme.text }}>Live Activity</Text>
            <TouchableOpacity className="px-4 py-2 rounded-full border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
              <Text className="font-bold text-[10px] uppercase" style={{ color: theme.accent }}>Gantt View</Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row flex-wrap gap-2 justify-between">
            {[...Array(21)].map((_, i) => (
              <View
                key={i}
                className="w-[12%] h-12 rounded-xl mb-1 border"
                style={[
                  { borderColor: theme.border },
                  i === 4 || i === 8 || i === 15 ? { backgroundColor: theme.accent } : i % 3 === 0 ? { backgroundColor: theme.accentMuted } : { backgroundColor: theme.background }
                ]}
              />
            ))}
          </View>
        </View>

        {/* Recent Alerts */}
        <View className="rounded-[32px] p-6 border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
          <Text className="font-bold text-lg mb-6" style={{ color: theme.text }}>Critical Alerts</Text>
          <View className="gap-4">
            <AlertItem title="Arena capacity reached" time="2m ago" type="warning" theme={theme} />
            <AlertItem title="New captain registered" time="15m ago" type="info" theme={theme} />
            <AlertItem title="Match results verified" time="1h ago" type="success" theme={theme} />
          </View>
        </View>
      </ScrollView>

      {/* FAB - Quick Add Dashboard */}
      <TouchableOpacity
        className="absolute bottom-8 right-8 w-14 h-14 rounded-2xl items-center justify-center shadow-2xl"
        style={{ elevation: 5 }}
      >
        <LinearGradient
          colors={[theme.accent, theme.accentDeep]}
          className="w-full h-full rounded-2xl items-center justify-center"
        >
          <FontAwesome name="plus" size={28} color={theme.accentContrast} />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}
