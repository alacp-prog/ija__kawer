import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, ScrollView, StatusBar, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { collection, onSnapshot, addDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { db } from '../../providers/firebase';
import { useAuth } from '../../providers/AuthProvider';
import { generateJoinCode } from '../../providers/MatchProvider';
import MatchCard from '../../components/MatchCard';
import HeaderBar from '../../components/HeaderBar';
import EmptyState from '../../components/EmptyState';
import { STRINGS } from '../../constants/strings';

export default function AdminMatchManagement() {
  const router = useRouter();
  const theme = useTheme();
  const { user } = useAuth();
  if (!user) { router.replace('/login'); return null; }
const [matches, setMatches] = useState([]);
  const [stadiums, setStadiums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState({
    stadium_id: '',
    scheduled_at: '',
    time: '20:45',
    max_players: '10'
  });

  useEffect(() => {
    // Fetch active stadiums for the form
    const fetchStadiums = async () => {
      try {
        const snap = await getDocs(collection(db, 'stadiums'));
        const data = snap.docs.filter(d => !d.id.startsWith('_') && d.data().is_active).map(d => ({ id: d.id, ...d.data() }));
        setStadiums(data);
      } catch (err) {
        console.error('Error fetching stadiums:', err);
      }
    };
    fetchStadiums();

    // Listen to all matches
    const unsubscribe = onSnapshot(collection(db, 'matches'), async (snapshot) => {
      try {
        const matchesData = [];
        for (const docSnap of snapshot.docs) {
          if (docSnap.id.startsWith('_')) continue;
          
          const data = { id: docSnap.id, ...docSnap.data() };
          
          // Populate stadium info manually for list display
          if (data.stadium_id) {
             const stadiumRef = stadiums.find(s => s.id === data.stadium_id);
             if (stadiumRef) {
                data.stadium = stadiumRef;
             } else {
                 // Or fetch from DB if not in local list
             }
          }
          matchesData.push(data);
        }
        
        // Sort by date desc
        matchesData.sort((a, b) => {
           const dA = a.scheduled_at?.toDate ? a.scheduled_at.toDate() : new Date(a.scheduled_at || 0);
           const dB = b.scheduled_at?.toDate ? b.scheduled_at.toDate() : new Date(b.scheduled_at || 0);
           return dB.getTime() - dA.getTime();
        });

        setMatches(matchesData);
      } catch (error) {
        console.error('Matches listener error', error);
      } finally {
        setLoading(false);
      }
    }, (error) => {
      console.error(error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [stadiums.length]); // refetch matches when stadiums load (simplification)

  const handleCreateMatch = async () => {
    if (!form.stadium_id || !form.scheduled_at || !form.time) {
      Alert.alert('Erreur', 'Veuillez sélectionner un stade, une date et une heure.');
      return;
    }

    try {
      const [year, month, day] = form.scheduled_at.split('-');
      const [hours, minutes] = form.time.split(':');
      
      const date = new Date(year, parseInt(month)-1, day, hours, minutes, 0, 0);

      const stadium = stadiums.find(s => s.id === form.stadium_id);

      await addDoc(collection(db, 'matches'), {
        title: `Match Admin ${stadium?.name || ''}`,
        stadium_id: form.stadium_id,
        organizer_id: user?.uid,
        scheduled_at: date,
        status: 'pending',
        format: '5 VS 5',
        max_players: parseInt(form.max_players, 10) || 10,
        current_count: 0,
        is_public: true,
        location: stadium?.location || '',
        join_code: generateJoinCode(),
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });

      Alert.alert('Succès', 'Nouveau match programmé.');
      setModalVisible(false);
      setForm({
        stadium_id: '',
        scheduled_at: '',
        time: '20:45',
        max_players: '10'
      });
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de programmer le match.');
      console.error(error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return theme.accent;
      case 'pending': return theme.warning;
      case 'cancelled': return theme.error;
      case 'completed': return theme.success;
      default: return theme.textSecondary;
    }
  };

  const filteredMatches = matches.filter(match =>
    match.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    match.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    match.stadium?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center" style={{ backgroundColor: theme.background }}>
        <ActivityIndicator color={theme.accent} size="large" />
      </View>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />

      {/* Quick Search */}
      <View className="px-5 pt-6 mb-6">
        <View className="rounded-2xl flex-row items-center px-5 py-4 border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
          <FontAwesome name="search" size={20} color={theme.accent} />
          <TextInput
            className="flex-1 ml-4 text-base font-medium"
            style={{ color: theme.text }}
            placeholder={STRINGS.SEARCH_PLACEHOLDER}
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <FlatList
        data={filteredMatches}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        renderItem={({ item }) => (
          <MatchCard match={item} theme={theme} onPress={() => {}} />
        )}
        ListHeaderComponent={<HeaderBar theme={theme} />}
      />

      {/* FAB */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className="absolute bottom-10 right-8 w-14 h-14 rounded-2xl items-center justify-center shadow-2xl"
      >
        <LinearGradient colors={[theme.accent, theme.accentDeep]} className="w-full h-full rounded-2xl items-center justify-center">
          <FontAwesome name="plus" size={28} color={theme.accentContrast} />
        </LinearGradient>
      </TouchableOpacity>

      {/* Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end" style={{ backgroundColor: theme.isDark ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.5)' }}>
          <View className="rounded-t-[40px] p-8 h-[85%] border-t" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <View className="flex-row justify-between items-center mb-8">
              <View>
                <Text className="text-[10px] font-extrabold uppercase mb-1" style={{ color: theme.accent }}>{STRINGS.NEW_FIXTURE}</Text>
                <Text className="text-3xl font-black" style={{ color: theme.text }}>{STRINGS.DEPLOY_FIXTURE}</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} className="w-10 h-10 rounded-xl items-center justify-center border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                <FontAwesome name="times" size={20} color={theme.accent} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="mb-6">
                <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Venue Selection</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
                  {stadiums.length === 0 ? <Text style={{color: theme.textSecondary}}>Aucun stade disponible</Text> : stadiums.map((s) => (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setForm({ ...form, stadium_id: s.id })}
                      className="mr-3 p-4 rounded-2xl border"
                      style={[
                        form.stadium_id === s.id
                          ? { backgroundColor: theme.accentMuted, borderColor: theme.accent }
                          : { backgroundColor: theme.background, borderColor: theme.border }
                      ]}
                    >
                      <FontAwesome name="map-marker" size={16} color={form.stadium_id === s.id ? theme.accent : theme.textSecondary} style={{ marginBottom: 8 }} />
                      <Text className="font-bold text-xs" style={{ color: form.stadium_id === s.id ? theme.text : theme.textSecondary }}>{s.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View className="flex-row gap-4 mb-6">
                <View className="flex-1">
                  <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Date (YYYY-MM-DD)</Text>
                  <TextInput
                    className="border rounded-xl p-4"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                    placeholder="2024-06-15"
                    placeholderTextColor={theme.textSecondary}
                    value={form.scheduled_at}
                    onChangeText={(t) => setForm({ ...form, scheduled_at: t })}
                  />
                </View>
                <View className="flex-1">
                  <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Time (HH:MM)</Text>
                  <TextInput
                    className="border rounded-xl p-4"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                    placeholder="20:45"
                    placeholderTextColor={theme.textSecondary}
                    value={form.time}
                    onChangeText={(t) => setForm({ ...form, time: t })}
                  />
                </View>
              </View>

              <View className="mb-6">
                 <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Max Players</Text>
                 <TextInput
                    className="border rounded-xl p-4"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                    placeholder="10"
                    placeholderTextColor={theme.textSecondary}
                    value={form.max_players}
                    onChangeText={(t) => setForm({ ...form, max_players: t })}
                    keyboardType="numeric"
                  />
              </View>

              <TouchableOpacity onPress={handleCreateMatch} className="mt-8 rounded-2xl overflow-hidden shadow-xl">
                <LinearGradient colors={[theme.accent, theme.accentDeep]} className="h-16 items-center justify-center">
                  <Text className="font-black text-lg" style={{ color: theme.accentContrast }}>DEPLOY FIXTURE</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
