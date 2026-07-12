import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../providers/AuthProvider';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, SafeAreaView, ScrollView, StatusBar, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { collection, deleteDoc, doc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../../providers/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../providers/firebase'; // Note: creating auth user logs out current admin, so we just create the document for demonstration or use a dummy uid.
// Since we don't have Cloud Functions or Admin SDK in this demo, we'll create a dummy auth uid for manual entries.

export default function AdminAthleteManagement() {
  const { user } = useAuth();
  if (!user) { router.replace('/login'); return null; }
  const router = useRouter();
  const theme = useTheme();
  const [isModalVisible, setModalVisible] = useState(false);
  const [isDetailModalVisible, setDetailModalVisible] = useState(false);
  const [athletes, setAthletes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [selectedAthlete, setSelectedAthlete] = useState(null);
  const [athleteHistory, setAthleteHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Form State
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    position: 'Attaquant',
    role: 'player'
  });

  const positions = ['Attaquant', 'Milieu', 'Défenseur', 'Gardien'];

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      const data = snapshot.docs
        .filter(doc => !doc.id.startsWith('_'))
        .map(doc => ({ id: doc.id, ...doc.data() }));
      setAthletes(data);
      setLoading(false);
    }, (error) => {
      console.error('Athletes error:', error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAddAthlete = async () => {
    if (!form.full_name) {
      Alert.alert('Erreur', 'Le nom est requis.');
      return;
    }

    try {
      // Pour une vraie app, il faudrait une Cloud Function pour créer l'auth sans déconnecter l'admin.
      // Ici, on crée juste un document avec un ID généré.
      const newRef = doc(collection(db, 'users'));
      await setDoc(newRef, {
        uid: newRef.id,
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        position: form.position,
        role: form.role,
        avatar_url: null,
        is_active: true,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      
      Alert.alert('Succès', 'Athlète ajouté avec succès.');
      setModalVisible(false);
      setForm({ full_name: '', email: '', phone: '', position: 'Attaquant', role: 'player' });
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Impossible d\'ajouter l\'athlète.');
    }
  };

  const handleViewDetails = async (athlete) => {
    setSelectedAthlete(athlete);
    setDetailModalVisible(true);
    setLoadingHistory(true);
    try {
      const q = query(collection(db, 'match_players'), where('user_id', '==', athlete.uid));
      const snap = await getDocs(q);
      const playerMatches = snap.docs.map(d => d.data());
      
      const matchesData = [];
      for (const pm of playerMatches) {
        const matchSnap = await getDocs(query(collection(db, 'matches'), where('__name__', '==', pm.match_id)));
        if (!matchSnap.empty) {
          const matchDoc = matchSnap.docs[0];
          matchesData.push({ id: matchDoc.id, ...matchDoc.data() });
        }
      }
      setAthleteHistory(matchesData);
    } catch (error) {
      console.error('History error:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const toggleStatus = async (userId, currentStatus) => {
      try {
        await updateDoc(doc(db, 'users', userId), {
          is_active: !currentStatus
        });
        if (selectedAthlete?.id === userId) {
          setSelectedAthlete({ ...selectedAthlete, is_active: !currentStatus });
        }
      } catch (error) {
        Alert.alert('Erreur', 'Impossible de changer le statut.');
      }
  };

  const deleteAthlete = (userId) => {
    Alert.alert(
      'Supprimer l\'athlète',
      'Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive', onPress: async () => {
            try {
              await deleteDoc(doc(db, 'users', userId));
              setDetailModalVisible(false);
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer.');
            }
          }
        }
      ]
    );
  };

  const filteredAthletes = athletes.filter(a => {
    const matchesSearch = a.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.phone?.includes(searchQuery);

    if (filter === 'All') return matchesSearch;
    if (filter === 'Captains') return matchesSearch && a.role === 'admin';
    if (filter === 'Active') return matchesSearch && a.is_active;
    if (filter === 'Inactive') return matchesSearch && !a.is_active;
    return matchesSearch;
  });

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
      {/* Search and Filters */}
      <View className="px-5 pt-6 mb-6">
        <View
          className="relative flex-row items-center rounded-xl px-4 py-3 mb-4 border"
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        >
          <FontAwesome name="search" size={20} color={theme.accent} style={{ opacity: 0.5 }} />
          <TextInput
            className="flex-1 ml-3 text-base font-bold"
            style={{ color: theme.text }}
            placeholder="Search roster..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
          {['All', 'Captains', 'Active', 'Inactive'].map((item) => (
            <TouchableOpacity
              key={item}
              onPress={() => setFilter(item)}
              className="px-6 py-2.5 rounded-full mr-2 border"
              style={[
                { borderColor: theme.border },
                filter === item ? { backgroundColor: theme.accent, borderColor: theme.accent } : { backgroundColor: theme.surface }
              ]}
            >
              <Text className="font-black text-[10px] uppercase tracking-widest" style={{ color: filter === item ? theme.accentContrast : theme.textSecondary }}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredAthletes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => handleViewDetails(item)}
            className="rounded-3xl p-5 mb-4 flex-row items-center justify-between border"
            style={[
              { backgroundColor: theme.surface, borderColor: theme.border },
              !item.is_active && { opacity: 0.6 }
            ]}
          >
            <View className="flex-row items-center flex-1">
              <View className="w-14 h-14 rounded-2xl items-center justify-center border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                {item.avatar_url ? (
                  <Image source={{ uri: item.avatar_url }} className="w-full h-full rounded-2xl" />
                ) : (
                  <FontAwesome name="user" size={24} color={theme.accent} />
                )}
              </View>
              <View className="ml-4 flex-1">
                <Text className="font-black text-lg leading-tight uppercase" style={{ color: theme.text }}>{item.full_name || 'Inconnu'}</Text>
                <Text className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: theme.textSecondary }} numberOfLines={1}>{item.email || item.phone || 'Pas de contact'}</Text>
                <View className="flex-row items-center">
                  <View className="px-2 py-0.5 rounded" style={{ backgroundColor: item.role === 'admin' ? theme.accentMuted : theme.background }}>
                    <Text className="font-black text-[8px] uppercase tracking-tighter" style={{ color: item.role === 'admin' ? theme.accent : theme.textSecondary }}>
                      {item.role === 'admin' ? 'CAPITAINE' : 'JOUEUR'}
                    </Text>
                  </View>
                  <Text className="text-[9px] ml-2 font-black uppercase tracking-widest" style={{ color: theme.textSecondary }}>• {item.position || 'Standard'}</Text>
                </View>
              </View>
            </View>

            <View className="items-end ml-4">
              <FontAwesome name="chevron-right" size={16} color={theme.accent} style={{ opacity: 0.3 }} />
            </View>
          </TouchableOpacity>
        )}
      />

      {/* FAB */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className="absolute bottom-10 right-8 w-16 h-16 rounded-2xl items-center justify-center shadow-2xl"
        style={{ shadowColor: theme.accent, elevation: 5 }}
      >
        <LinearGradient colors={[theme.accent, theme.accentDeep]} className="w-full h-full rounded-2xl items-center justify-center">
          <FontAwesome name="plus" size={32} color={theme.accentContrast} />
        </LinearGradient>
      </TouchableOpacity>

      {/* Registration Modal */}
      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end" style={{ backgroundColor: theme.isDark ? 'rgba(19,19,22,0.95)' : 'rgba(0,0,0,0.5)' }}>
          <View className="rounded-t-[40px] p-8 h-[85%] border-t" style={{ backgroundColor: theme.surface, borderTopColor: theme.accent + '20' }}>
            <View className="flex-row justify-between items-center mb-10">
              <View>
                <Text className="text-[10px] font-black uppercase mb-1 tracking-widest" style={{ color: theme.accent }}>Athlete Entry</Text>
                <Text className="text-3xl font-black" style={{ color: theme.text }}>ENRÔLER</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} className="w-12 h-12 rounded-2xl items-center justify-center border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                <FontAwesome name="times" size={20} color={theme.accent} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="space-y-6">
              <View>
                <Text className="mb-3 font-black text-[9px] uppercase tracking-widest ml-1" style={{ color: theme.accent }}>Identity</Text>
                <TextInput
                  className="border rounded-2xl p-5 font-bold"
                  style={{ backgroundColor: theme.background, borderColor: theme.border, color: theme.text }}
                  placeholder="Full Name"
                  placeholderTextColor={theme.isDark ? '#353438' : '#cbd5e1'}
                  value={form.full_name}
                  onChangeText={(t) => setForm({ ...form, full_name: t })}
                />
              </View>
              <View>
                <Text className="mb-3 font-black text-[9px] uppercase tracking-widest ml-1" style={{ color: theme.accent }}>Contact Email</Text>
                <TextInput
                  className="border rounded-2xl p-5 font-bold"
                  style={{ backgroundColor: theme.background, borderColor: theme.border, color: theme.text }}
                  placeholder="votre@agence.com"
                  placeholderTextColor={theme.isDark ? '#353438' : '#cbd5e1'}
                  value={form.email}
                  onChangeText={(t) => setForm({ ...form, email: t })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              <View>
                <Text className="mb-3 font-black text-[9px] uppercase tracking-widest ml-1" style={{ color: theme.accent }}>Phone Number</Text>
                <TextInput
                  className="border rounded-2xl p-5 font-bold"
                  style={{ backgroundColor: theme.background, borderColor: theme.border, color: theme.text }}
                  placeholder="+216 ..."
                  placeholderTextColor={theme.isDark ? '#353438' : '#cbd5e1'}
                  value={form.phone}
                  onChangeText={(t) => setForm({ ...form, phone: t })}
                  keyboardType="phone-pad"
                />
              </View>
              <View className="flex-row gap-4">
                <View className="flex-1">
                  <Text className="mb-3 font-black text-[9px] uppercase tracking-widest ml-1" style={{ color: theme.accent }}>Position</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View className="flex-row gap-2">
                      {positions.map(p => (
                        <TouchableOpacity
                          key={p}
                          onPress={() => setForm({ ...form, position: p })}
                          className="px-4 py-3 rounded-xl border"
                          style={[
                            { borderColor: theme.border },
                            form.position === p ? { backgroundColor: theme.accent, borderColor: theme.accent } : { backgroundColor: theme.background }
                          ]}
                        >
                          <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: form.position === p ? theme.accentContrast : theme.textSecondary }}>{p}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              </View>

              <TouchableOpacity onPress={handleAddAthlete} className="mt-10 overflow-hidden rounded-[24px]">
                <LinearGradient colors={[theme.accent, theme.accentDeep]} className="h-16 items-center justify-center">
                  <Text className="font-black text-xs uppercase tracking-widest" style={{ color: theme.accentContrast }}>{"VALIDER L'ENRÔLEMENT"}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Detail Modal */}
      <Modal visible={isDetailModalVisible} animationType="slide" transparent>
        <View className="flex-1" style={{ backgroundColor: theme.background }}>
          <SafeAreaView className="flex-1">
            {/* Header */}
            <View className="px-8 pt-6 pb-4 flex-row justify-between items-center">
              <TouchableOpacity onPress={() => setDetailModalVisible(false)} className="w-12 h-12 rounded-2xl items-center justify-center border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                <FontAwesome name="chevron-right" size={20} color={theme.accent} style={{ transform: [{ rotate: '180deg' }] }} />
              </TouchableOpacity>
              <Text className="font-black text-xs uppercase tracking-[4px]" style={{ color: theme.text }}>Dossier Athlète</Text>
              <TouchableOpacity onPress={() => deleteAthlete(selectedAthlete?.id)} className="w-12 h-12 rounded-2xl items-center justify-center border" style={{ backgroundColor: theme.red + '10', borderColor: theme.red + '20' }}>
                <FontAwesome name="trash" size={18} color={theme.red} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="flex-1 px-8">
              {/* Profile Card */}
              <View className="rounded-[40px] p-8 items-center border mt-6" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                <View className="w-24 h-24 rounded-[32px] items-center justify-center mb-6 border shadow-2xl" style={{ backgroundColor: theme.background, borderColor: theme.accent + '20' }}>
                  {selectedAthlete?.avatar_url ? (
                    <Image source={{ uri: selectedAthlete.avatar_url }} className="w-full h-full rounded-[32px]" />
                  ) : (
                    <FontAwesome name="user" size={40} color={theme.accent} />
                  )}
                </View>
                <Text className="text-2xl font-black mb-1 uppercase text-center" style={{ color: theme.text }}>{selectedAthlete?.full_name}</Text>
                <Text className="text-[10px] font-black uppercase tracking-[4px] mb-6" style={{ color: theme.accent }}>{selectedAthlete?.position || 'Agent de Terrain'}</Text>

                <View className="flex-row items-center rounded-2xl px-6 py-4 border w-full" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                  <View className="flex-1">
                    <Text className="text-[8px] font-black uppercase tracking-widest mb-1" style={{ color: theme.textSecondary }}>Autorisation</Text>
                    <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: selectedAthlete?.is_active ? theme.accent : theme.red }}>
                      {selectedAthlete?.is_active ? 'Opérationnel' : 'Suspendu'}
                    </Text>
                  </View>
                  <Switch
                    value={selectedAthlete?.is_active}
                    onValueChange={() => toggleStatus(selectedAthlete?.id, selectedAthlete?.is_active)}
                    trackColor={{ false: theme.isDark ? theme.border : '#e2e8f0', true: theme.accent }}
                    thumbColor={selectedAthlete?.is_active ? theme.accentContrast : theme.textSecondary}
                  />
                </View>
              </View>

              {/* Contact Info */}
              <View className="mt-8 gap-4">
                <View className="rounded-3xl p-5 border flex-row items-center" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                  <View className="w-10 h-10 rounded-xl items-center justify-center mr-4 border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                    <FontAwesome name="envelope" size={16} color={theme.accent} />
                  </View>
                  <View>
                    <Text className="text-[8px] font-black uppercase tracking-widest mb-0.5" style={{ color: theme.textSecondary }}>Canal Email</Text>
                    <Text className="text-[11px] font-bold" style={{ color: theme.text }}>{selectedAthlete?.email || 'Non renseigné'}</Text>
                  </View>
                </View>
                <View className="rounded-3xl p-5 border flex-row items-center" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                  <View className="w-10 h-10 rounded-xl items-center justify-center mr-4 border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                    <FontAwesome name="phone" size={16} color={theme.accent} />
                  </View>
                  <View>
                    <Text className="text-[8px] font-black uppercase tracking-widest mb-0.5" style={{ color: theme.textSecondary }}>Canal Téléphonique</Text>
                    <Text className="text-[11px] font-bold" style={{ color: theme.text }}>{selectedAthlete?.phone || 'Non renseigné'}</Text>
                  </View>
                </View>
              </View>

              {/* History */}
              <View className="mt-10 mb-20">
                <View className="flex-row justify-between items-center mb-6">
                  <Text className="font-black text-xs uppercase tracking-widest" style={{ color: theme.text }}>Missions Organisées</Text>
                  <View className="rounded-full px-3 py-1" style={{ backgroundColor: theme.accentMuted }}>
                    <Text className="text-[9px] font-black tracking-tighter" style={{ color: theme.accent }}>{athleteHistory.length} MATCHS</Text>
                  </View>
                </View>

                {loadingHistory ? (
                  <ActivityIndicator color={theme.accent} />
                ) : athleteHistory.length === 0 ? (
                  <View className="rounded-3xl p-10 border items-center border-dashed" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                    <FontAwesome name="trophy" size={32} color={theme.textSecondary} />
                    <Text className="font-black text-[9px] uppercase tracking-widest mt-4" style={{ color: theme.textSecondary }}>Aucune mission initiée</Text>
                  </View>
                ) : (
                  athleteHistory.map(match => (
                    <View key={match.id} className="rounded-3xl p-5 mb-3 border flex-row justify-between items-center" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                      <View>
                        <Text className="font-black text-sm uppercase mb-1" style={{ color: theme.text }}>{match.stadiums?.name || 'Match Tactical'}</Text>
                        <View className="flex-row items-center">
                          <FontAwesome name="calendar" size={10} color={theme.textSecondary} />
                          <Text className="text-[9px] font-black uppercase tracking-widest ml-1.5" style={{ color: theme.textSecondary }}>
                            {match.scheduled_at?.toDate ? new Date(match.scheduled_at.toDate()).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : 'Inconnue'}
                          </Text>
                        </View>
                      </View>
                      <View className="px-3 py-1.5 rounded-xl border" style={{ backgroundColor: theme.background, borderColor: theme.border }}>
                        <Text className="text-[8px] font-black uppercase tracking-widest" style={{ color: theme.accent }}>{match.format}</Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}
