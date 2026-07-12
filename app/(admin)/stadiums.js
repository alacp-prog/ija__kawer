import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../providers/AuthProvider';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ImageBackground, Modal, ScrollView, StatusBar, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { addDoc, collection, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../../providers/firebase';

export default function AdminStadiumManagement() {
  const { user } = useAuth();
  if (!user) { router.replace('/login'); return null; }
  const router = useRouter();
  const theme = useTheme();
  const [stadiums, setStadiums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentStadium, setCurrentStadium] = useState(null);
  const [form, setForm] = useState({
    name: '',
    location: '',
    price_per_hour: '',
    description: '',
    is_active: true,
    capacity: '40',
    image_url: ''
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'stadiums'), (snapshot) => {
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
  }, []);

  const openEditModal = (stadium) => {
    if (stadium) {
      setCurrentStadium(stadium);
      setForm({
        name: stadium.name,
        location: stadium.location,
        price_per_hour: stadium.price_per_hour?.toString() || '0',
        description: stadium.description || '',
        is_active: stadium.is_active ?? true,
        capacity: stadium.capacity?.toString() || '40',
        image_url: stadium.image_url || ''
      });
    } else {
      setCurrentStadium(null);
      setForm({ name: '', location: '', price_per_hour: '250', description: '', is_active: true, capacity: '40', image_url: '' });
    }
    setEditModalVisible(true);
  };

  const saveStadium = async () => {
    if (!form.name || !form.location) {
      Alert.alert('Erreur', 'Veuillez remplir les champs obligatoires.');
      return;
    }

    try {
      const stadiumData = {
        name: form.name.trim(),
        location: form.location.trim(),
        price_per_hour: parseFloat(form.price_per_hour) || 0,
        description: form.description.trim(),
        is_active: form.is_active,
        capacity: parseInt(form.capacity, 10) || 40,
        image_url: form.image_url.trim() || null,
        updated_at: serverTimestamp()
      };

      if (currentStadium) {
        await updateDoc(doc(db, 'stadiums', currentStadium.id), stadiumData);
      } else {
        stadiumData.created_at = serverTimestamp();
        await addDoc(collection(db, 'stadiums'), stadiumData);
      }

      Alert.alert('Succès', 'Stade enregistré.');
      setEditModalVisible(false);
    } catch (error) {
      Alert.alert('Erreur', "Impossible d'enregistrer.");
      console.error(error);
    }
  };

  const toggleStatus = async (stadiumId, currentStatus) => {
    try {
      await updateDoc(doc(db, 'stadiums', stadiumId), {
        is_active: !currentStatus
      });
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de modifier le statut.');
    }
  };

  const filteredStadiums = stadiums.filter(s =>
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.location?.toLowerCase().includes(searchQuery.toLowerCase())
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
      <View className="px-5 pt-6 mb-4 flex-row items-center justify-between">
        <View className="rounded-lg border px-4 py-3 flex-row items-center flex-1 mr-4" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
          <FontAwesome name="search" size={16} color={theme.textSecondary} />
          <TextInput
            className="flex-1 ml-3 text-xs font-bold uppercase"
            style={{ color: theme.text }}
            placeholder="Search venue catalog..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity
          onPress={() => openEditModal(null)}
          className="w-12 h-12 rounded-xl items-center justify-center shadow-lg"
          style={{ backgroundColor: theme.accent }}
        >
          <FontAwesome name="plus" size={24} color={theme.accentContrast} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredStadiums}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        renderItem={({ item }) => (
          <View className={`rounded-3xl mb-6 overflow-hidden border ${item.is_active ? '' : 'opacity-60'}`} style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <View className="h-40 relative">
              <ImageBackground
                source={{ uri: item.image_url || 'https://images.unsplash.com/photo-1540747913346-19e3adbb17c1?q=80&w=800&auto=format&fit=crop' }}
                className="w-full h-full"
              >
                <LinearGradient colors={['rgba(0, 0, 0, 0.4)', 'rgba(0, 0, 0, 0.9)']} className="absolute inset-0" />
                <View className="absolute bottom-4 left-4">
                  <Text className="text-white font-black text-xl">{item.name}</Text>
                  <View className="flex-row items-center mt-1">
                    <FontAwesome name="map-marker" size={10} color={theme.accent} />
                    <Text className="text-[10px] ml-1" style={{ color: 'rgba(255,255,255,0.7)' }}>{item.location}</Text>
                  </View>
                </View>
              </ImageBackground>
            </View>

            <View className="p-4 flex-row justify-between items-center" style={{ backgroundColor: theme.surface }}>
              <View className="flex-row gap-4">
                <View>
                  <Text className="font-black text-xs" style={{ color: theme.accent }}>{item.price_per_hour} DH</Text>
                  <Text className="text-[8px] uppercase font-bold" style={{ color: theme.textSecondary }}>Hourly Rate</Text>
                </View>
                <View>
                  <Text className="font-black text-xs" style={{ color: theme.text }}>{item.capacity || 40}</Text>
                  <Text className="text-[8px] uppercase font-bold" style={{ color: theme.textSecondary }}>Capacity</Text>
                </View>
              </View>

              <View className="flex-row items-center gap-3">
                <Switch
                  value={item.is_active}
                  onValueChange={() => toggleStatus(item.id, item.is_active)}
                  trackColor={{ false: theme.border, true: theme.accent }}
                  thumbColor={item.is_active ? theme.accentContrast : theme.textSecondary}
                />
                <TouchableOpacity onPress={() => openEditModal(item)} className="p-2 rounded-lg border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                  <FontAwesome name="pencil" size={16} color={theme.accent} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />

      {/* Edit Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end" style={{ backgroundColor: theme.isDark ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.5)' }}>
          <View className="rounded-t-[40px] p-8 h-[85%] border-t" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <View className="flex-row justify-between items-center mb-8">
              <View>
                <Text className="text-[10px] font-black uppercase mb-1" style={{ color: theme.accent }}>Venue Control</Text>
                <Text className="text-3xl font-black" style={{ color: theme.text }}>{currentStadium ? 'OPTIMIZE' : 'DEPLOY'}</Text>
              </View>
              <TouchableOpacity onPress={() => setEditModalVisible(false)} className="w-10 h-10 rounded-xl items-center justify-center border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                <FontAwesome name="times" size={20} color={theme.accent} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="mb-6">
                <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Stadium Name</Text>
                <TextInput
                  className="border rounded-xl p-4"
                  style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                  value={form.name}
                  onChangeText={(t) => setForm({ ...form, name: t })}
                  placeholder="Elite Stadium A"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
              <View className="mb-6">
                <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Location</Text>
                <TextInput
                  className="border rounded-xl p-4"
                  style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                  value={form.location}
                  onChangeText={(t) => setForm({ ...form, location: t })}
                  placeholder="Casablanca"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
              <View className="flex-row gap-4 mb-6">
                <View className="flex-1">
                  <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Hourly Rate (DH)</Text>
                  <TextInput
                    className="border rounded-xl p-4"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                    value={form.price_per_hour}
                    onChangeText={(t) => setForm({ ...form, price_per_hour: t })}
                    keyboardType="numeric"
                  />
                </View>
                <View className="flex-1">
                  <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Capacity</Text>
                  <TextInput
                    className="border rounded-xl p-4"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                    value={form.capacity}
                    onChangeText={(t) => setForm({ ...form, capacity: t })}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              <View className="mb-6">
                <Text className="mb-2 font-bold text-[10px] uppercase" style={{ color: theme.textSecondary }}>Image URL</Text>
                <TextInput
                  className="border rounded-xl p-4 text-xs"
                  style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
                  value={form.image_url}
                  onChangeText={(t) => setForm({ ...form, image_url: t })}
                  placeholder="https://..."
                />
              </View>

              <TouchableOpacity onPress={saveStadium} className="mt-8 rounded-2xl overflow-hidden shadow-xl">
                <LinearGradient colors={[theme.accent, theme.accentDeep]} className="h-16 items-center justify-center">
                  <Text className="font-black text-lg" style={{ color: theme.accentContrast }}>SAVE SPECIFICATIONS</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
