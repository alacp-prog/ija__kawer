import { useLocalSearchParams, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { collection, doc, getDocs, getDoc, query, serverTimestamp, where } from 'firebase/firestore';
import { db } from '../../providers/firebase';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../hooks/useTheme';
import { useMatches } from '../../providers/MatchProvider';

const ITEM_H = 48;
const VISIBLE = 5;

function WheelPicker({ data, selectedIndex, onSelect, labelKey = 'label' }) {
  const theme = useTheme();
  const ref = useRef(null);

  useEffect(() => {
    setTimeout(() => ref.current?.scrollToIndex({ index: selectedIndex, animated: false }), 50);
  }, [selectedIndex]);

  const paddedData = [null, null, ...data, null, null];

  return (
    <View style={{ height: ITEM_H * VISIBLE, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: ITEM_H * 2, left: 0, right: 0, height: ITEM_H, backgroundColor: theme.accent + '22', borderRadius: 12, borderWidth: 1, borderColor: theme.accent + '55' }} />
      <FlatList
        ref={ref}
        data={paddedData}
        keyExtractor={(_, i) => String(i)}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        getItemLayout={(_, index) => ({ length: ITEM_H, offset: ITEM_H * index, index })}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
          if (idx >= 0 && idx < data.length) onSelect(idx);
        }}
        renderItem={({ item, index }) => {
          if (!item) return <View style={{ height: ITEM_H }} />;
          const realIdx = index - 2;
          const isSelected = realIdx === selectedIndex;
          return (
            <TouchableOpacity
              style={{ height: ITEM_H, alignItems: 'center', justifyContent: 'center' }}
              onPress={() => { onSelect(realIdx); ref.current?.scrollToIndex({ index: realIdx + 2, animated: true }); }}
            >
              <Text style={{ color: isSelected ? theme.accent : theme.textSecondary, fontSize: isSelected ? 18 : 14, fontWeight: isSelected ? '900' : '600', opacity: isSelected ? 1 : 0.5 }}>
                {item[labelKey]}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
function buildDays(year, month) {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => ({ label: String(i + 1).padStart(2, '0'), value: i + 1 }));
}

function DatePickerModal({ visible, date, onConfirm, onCancel }) {
  const theme = useTheme();
  const now = new Date();
  const years = Array.from({ length: 3 }, (_, i) => { const y = now.getFullYear() + i; return { label: String(y), value: y }; });
  const months = MONTHS.map((m, i) => ({ label: m, value: i }));
  const [dayIdx, setDayIdx] = useState(date.getDate() - 1);
  const [monthIdx, setMonthIdx] = useState(date.getMonth());
  const [yearIdx, setYearIdx] = useState(Math.max(0, date.getFullYear() - now.getFullYear()));
  const days = buildDays(years[yearIdx].value, monthIdx);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: theme.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}>
          <Text style={{ color: theme.text, fontWeight: '900', fontSize: 16, textAlign: 'center', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 2 }}>Choisir une date</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ width: 55 }}><Text style={{ color: theme.textSecondary, fontSize: 10, fontWeight: '700', textAlign: 'center', marginBottom: 4, textTransform: 'uppercase' }}>Jour</Text><WheelPicker data={days} selectedIndex={Math.min(dayIdx, days.length - 1)} onSelect={setDayIdx} /></View>
            <View style={{ flex: 1 }}><Text style={{ color: theme.textSecondary, fontSize: 10, fontWeight: '700', textAlign: 'center', marginBottom: 4, textTransform: 'uppercase' }}>Mois</Text><WheelPicker data={months} selectedIndex={monthIdx} onSelect={setMonthIdx} /></View>
            <View style={{ width: 75 }}><Text style={{ color: theme.textSecondary, fontSize: 10, fontWeight: '700', textAlign: 'center', marginBottom: 4, textTransform: 'uppercase' }}>Année</Text><WheelPicker data={years} selectedIndex={yearIdx} onSelect={setYearIdx} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <TouchableOpacity onPress={onCancel} style={{ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border, flexDirection: 'row', gap: 8 }}>
              <FontAwesome name="times" size={16} color={theme.textSecondary} /><Text style={{ color: theme.textSecondary, fontWeight: '800' }}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { const safeDay = Math.min(dayIdx + 1, days.length); const d = new Date(years[yearIdx].value, monthIdx, safeDay, 18, 0, 0); onConfirm(d); }} style={{ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent, flexDirection: 'row', gap: 8 }}>
              <FontAwesome name="check" size={16} color={theme.accentContrast} /><Text style={{ color: theme.accentContrast, fontWeight: '900' }}>Confirmer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function TimePickerModal({ visible, date, onConfirm, onCancel }) {
  const theme = useTheme();
  const hours = Array.from({ length: 24 }, (_, i) => ({ label: String(i).padStart(2, '0'), value: i }));
  const minutes = Array.from({ length: 12 }, (_, i) => ({ label: String(i * 5).padStart(2, '0'), value: i * 5 }));
  const [hIdx, setHIdx] = useState(date.getHours());
  const [mIdx, setMIdx] = useState(Math.round(date.getMinutes() / 5));

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: theme.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}>
          <Text style={{ color: theme.text, fontWeight: '900', fontSize: 16, textAlign: 'center', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 2 }}>{"Choisir l'heure"}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <View style={{ width: 80 }}><Text style={{ color: theme.textSecondary, fontSize: 10, fontWeight: '700', textAlign: 'center', marginBottom: 4, textTransform: 'uppercase' }}>Heure</Text><WheelPicker data={hours} selectedIndex={hIdx} onSelect={setHIdx} /></View>
            <Text style={{ color: theme.accent, fontSize: 28, fontWeight: '900', marginTop: 8 }}>:</Text>
            <View style={{ width: 80 }}><Text style={{ color: theme.textSecondary, fontSize: 10, fontWeight: '700', textAlign: 'center', marginBottom: 4, textTransform: 'uppercase' }}>Minutes</Text><WheelPicker data={minutes} selectedIndex={mIdx} onSelect={setMIdx} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <TouchableOpacity onPress={onCancel} style={{ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border, flexDirection: 'row', gap: 8 }}>
              <FontAwesome name="times" size={16} color={theme.textSecondary} /><Text style={{ color: theme.textSecondary, fontWeight: '800' }}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { const d = new Date(date); d.setHours(hours[hIdx].value, minutes[mIdx].value, 0, 0); onConfirm(d); }} style={{ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent, flexDirection: 'row', gap: 8 }}>
              <FontAwesome name="check" size={16} color={theme.accentContrast} /><Text style={{ color: theme.accentContrast, fontWeight: '900' }}>Confirmer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Screen: CreateMatch
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */
export default function CreateMatch() {
  const router = useRouter();
  const theme = useTheme();
  const { user } = useAuth();
  const { editId } = useLocalSearchParams();
  const isEditing = !!editId;

  const [showDateModal, setShowDateModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stadiums, setStadiums] = useState([]);
  const [loadingStadiums, setLoadingStadiums] = useState(true);
  const { createMatch, updateMatch } = useMatches();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(18, 0, 0, 0);

  const [selectedDateTime, setSelectedDateTime] = useState(tomorrow);
  const [title, setTitle] = useState('');
  const [selectedStadiumId, setSelectedStadiumId] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('10');
  const [isPublic, setIsPublic] = useState(true);
  const [format, setFormat] = useState('5 VS 5');

  const formats = [
    { label: '5 VS 5', players: 10 },
    { label: '7 VS 7', players: 14 },
    { label: '11 VS 11', players: 22 },
  ];

  const formatDate = (d) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const formatTime = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  // Charger les stades actifs
  useEffect(() => {
    if (!user) return;
    const fetchStadiums = async () => {
      try {
        const q = query(collection(db, 'stadiums'), where('is_active', '==', true));
        const snap = await getDocs(q);
        const data = snap.docs.filter(d => !d.id.startsWith('_')).map(d => ({ id: d.id, ...d.data() }));
        setStadiums(data);
      } catch (e) {
        console.error('Error fetching stadiums:', e);
      } finally {
        setLoadingStadiums(false);
      }
    };
    fetchStadiums();
  }, []);

  // Si édition : charger les données existantes
  useEffect(() => {
    if (editId) {
      const loadMatch = async () => {
        try {
          const snap = await getDoc(doc(db, 'matches', editId));
          if (snap.exists()) {
            const data = snap.data();
            setTitle(data.title || '');
            setSelectedStadiumId(data.stadium_id || '');
            setIsPublic(data.is_public ?? true);
            const fmt = data.format || '5 VS 5';
            setFormat(fmt);
            const found = formats.find(f => f.label === fmt);
            setMaxPlayers(String(found?.players || data.max_players || 10));
            if (data.scheduled_at?.toDate) {
              setSelectedDateTime(data.scheduled_at.toDate());
            }
          }
        } catch (e) { console.error('Load match error:', e); }
      };
      loadMatch();
    }
  }, [editId]);

  const handleSubmit = async () => {
    if (!title.trim()) { Alert.alert('Titre requis', 'Veuillez donner un titre à votre match.'); return; }
    if (!selectedStadiumId) { Alert.alert('Stade requis', 'Veuillez sélectionner un stade.'); return; }

    setLoading(true);
    try {
      const selectedStadium = stadiums.find(s => s.id === selectedStadiumId);
      const matchData = {
        title: title.trim(),
        stadium_id: selectedStadiumId,
        organizer_id: user.uid,
        scheduled_at: selectedDateTime,
        status: 'confirmed',
        format,
        max_players: formats.find(f => f.label === format)?.players || 10,
        is_public: isPublic,
        location: selectedStadium?.location || '',
        updated_at: serverTimestamp(),
      };

      if (isEditing) {
        await updateMatch(editId, matchData);
        Alert.alert('Succès', 'Match mis à jour avec succès.');
        router.replace('/(tabs)/matches');
      } else {
        await createMatch(matchData);
        
        Alert.alert('Succès', 'Match créé avec succès !');
        // Rediriger vers mes matchs pour voir le nouveau match (le refresh se fait automatiquement via onSnapshot)
        router.replace('/my-matches');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder le match.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? "light-content" : "dark-content"} />
      <DatePickerModal visible={showDateModal} date={selectedDateTime} onConfirm={(d) => { const merged = new Date(d); merged.setHours(selectedDateTime.getHours(), selectedDateTime.getMinutes(), 0, 0); setSelectedDateTime(merged); setShowDateModal(false); }} onCancel={() => setShowDateModal(false)} />
      <TimePickerModal visible={showTimeModal} date={selectedDateTime} onConfirm={(d) => { setSelectedDateTime(d); setShowTimeModal(false); }} onCancel={() => setShowTimeModal(false)} />

      <SafeAreaView style={{ backgroundColor: theme.surface }}>
        <View style={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.surface, borderBottomWidth: 1, borderBottomColor: theme.border }}>
          <Image source={require('../../assets/images/logoo.png')} style={{ width: 32, height: 32, resizeMode: 'contain' }} />
          <Text style={{ color: theme.text, fontSize: 20, fontWeight: '900', textTransform: 'uppercase', letterSpacing: -1, marginTop: 4 }}>
            {isEditing ? 'MODIFIER LE MATCH' : 'CRÉER UN MATCH'}
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView style={{ flex: 1, paddingHorizontal: 24, paddingTop: 24 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }} keyboardShouldPersistTaps="handled">

        {/* Titre */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 3, marginBottom: 12 }}>Titre du match *</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, height: 56 }}>
            <FontAwesome name="file-text" size={18} color={theme.accent} />
            <TextInput
              style={{ flex: 1, marginLeft: 12, fontSize: 15, fontWeight: '700', color: theme.text }}
              placeholder="Ex: Derby du quartier, Match amical..."
              placeholderTextColor={theme.textSecondary}
              value={title}
              onChangeText={setTitle}
              maxLength={60}
            />
          </View>
        </View>

        {/* Format */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 3, marginBottom: 12 }}>Format</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {formats.map(f => (
              <TouchableOpacity key={f.label} onPress={() => { setFormat(f.label); setMaxPlayers(String(f.players)); }} style={{ flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center', backgroundColor: format === f.label ? theme.accent : theme.surface, borderColor: format === f.label ? theme.accent : theme.border }}>
                <Text style={{ color: format === f.label ? theme.accentContrast : theme.textSecondary, fontWeight: '900', fontSize: 11 }}>{f.label}</Text>
                <Text style={{ color: format === f.label ? theme.accentContrast : theme.textSecondary, fontWeight: '700', fontSize: 9, marginTop: 2 }}>{f.players} joueurs</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stade */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 3, marginBottom: 12 }}>Stade *</Text>
          {loadingStadiums ? (
            <ActivityIndicator color={theme.accent} />
          ) : stadiums.length === 0 ? (
            <View style={{ padding: 16, borderRadius: 16, borderWidth: 1, backgroundColor: theme.surface, borderColor: theme.border, borderStyle: 'dashed' }}>
              <Text style={{ color: theme.textSecondary, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>Aucun stade disponible</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {stadiums.map(s => (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setSelectedStadiumId(s.id)}
                  style={{ marginRight: 12, padding: 16, borderRadius: 16, borderWidth: 1, minWidth: 140, backgroundColor: selectedStadiumId === s.id ? theme.accentMuted : theme.surface, borderColor: selectedStadiumId === s.id ? theme.accent : theme.border }}
                >
                  <FontAwesome name="map-marker" size={16} color={selectedStadiumId === s.id ? theme.accent : theme.textSecondary} style={{ marginBottom: 8 }} />
                  <Text style={{ color: selectedStadiumId === s.id ? theme.text : theme.textSecondary, fontWeight: '700', fontSize: 13 }} numberOfLines={2}>{s.name}</Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 10, marginTop: 4 }}>{s.price_per_hour} MAD/h</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Date */}
        <View style={{ marginBottom: 16 }}>
          <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 3, marginBottom: 12 }}>Date *</Text>
          <TouchableOpacity onPress={() => setShowDateModal(true)} activeOpacity={0.7} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, height: 56 }}>
            <FontAwesome name="calendar" size={18} color={theme.accent} />
            <Text style={{ flex: 1, marginLeft: 12, fontSize: 15, fontWeight: '700', color: theme.text, textTransform: 'capitalize' }}>{formatDate(selectedDateTime)}</Text>
          </TouchableOpacity>
        </View>

        {/* Heure */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 3, marginBottom: 12 }}>Heure *</Text>
          <TouchableOpacity onPress={() => setShowTimeModal(true)} activeOpacity={0.7} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, height: 56 }}>
            <FontAwesome name="clock-o" size={18} color={theme.accent} />
            <Text style={{ flex: 1, marginLeft: 12, fontSize: 15, fontWeight: '700', color: theme.text }}>{formatTime(selectedDateTime)}</Text>
          </TouchableOpacity>
        </View>

        {/* Publier */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          style={{ height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#237D2C', opacity: loading ? 0.7 : 1 }}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 16, textTransform: 'uppercase', fontStyle: 'italic' }}>
              {isEditing ? 'METTRE À JOUR' : 'PUBLIER LE MATCH'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
