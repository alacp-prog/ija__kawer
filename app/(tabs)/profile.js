import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    View
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import AnimatedPressable from '../../components/AnimatedPressable';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../providers/AuthProvider';
import { useUser } from '../../providers/UserProvider';
import { db } from '../../providers/firebase';

/**
 * Screen: ProfileScreen
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */
export default function ProfileScreen() {
  const router = useRouter();
  const theme = useTheme();
  const headerOverlay = theme.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)';
  const { user, profile, logout } = useAuth();
  const { updateProfile, isUpdating } = useUser();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ matchesPlayed: 0, goals: 0 });
  const displayProfile = profile ?? {
    id: user?.uid,
    uid: user?.uid,
    email: user?.email,
    full_name: user?.displayName ?? 'Utilisateur',
    avatar_url: user?.photoURL ?? null,
    role: 'player',
    position: 'Attaquant',
  };

  useEffect(() => {
    if (!user) return;

    const fetchHistory = async () => {
      try {
        const q = query(collection(db, 'match_players'), where('user_id', '==', user.uid));
        const snap = await getDocs(q);
        const playerMatches = snap.docs.map(d => d.data());
        
        let matchesPlayed = 0;
        const matchesData = [];

        for (const pm of playerMatches) {
          const matchRef = doc(db, 'matches', pm.match_id);
          const matchSnap = await getDoc(matchRef);
          if (matchSnap.exists()) {
            const mData = { id: matchSnap.id, ...matchSnap.data(), status_player: pm.status };
            matchesData.push(mData);
            if (mData.status === 'completed') {
              matchesPlayed++;
            }
          }
        }
        
        // Trier par date
        matchesData.sort((a, b) => {
           const dA = a.scheduled_at?.toDate ? a.scheduled_at.toDate().getTime() : 0;
           const dB = b.scheduled_at?.toDate ? b.scheduled_at.toDate().getTime() : 0;
           return dB - dA;
        });

        setHistory(matchesData);
        setStats({ matchesPlayed, goals: matchesPlayed * 2 }); // Exemple stat fictive
      } catch (error) {
        console.error('Error fetching history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [user]);

  const handleLogout = async () => {
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnexion', style: 'destructive', onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
      } }
    ]);
  };

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={theme.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? "light-content" : "dark-content"} />

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Header Profile */}
        <Animated.View entering={FadeIn.duration(400)}>
        <LinearGradient
          colors={theme.isDark ? ['#237D2C', '#131f00'] : ['#E8F5E9', '#C8E6C9']}
          style={{ paddingHorizontal: 24, paddingTop: 60, paddingBottom: 32, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Image source={require('../../assets/images/logoo.png')} style={{ width: 32, height: 32, resizeMode: 'contain' }} />
              <Text style={{ color: theme.text, fontSize: 16, fontWeight: '900', letterSpacing: 2 }}>PROFIL</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <AnimatedPressable
                onPress={() => {
                  setEditName(displayProfile.full_name || '');
                  setEditPosition(displayProfile.position || '');
                  setIsEditingProfile(true);
                }}
                style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: headerOverlay, alignItems: 'center', justifyContent: 'center' }}
                scaleTo={0.9}
                haptic={false}
                accessibilityRole="button"
                accessibilityLabel="Modifier le profil"
              >
                <FontAwesome name="cog" size={20} color={theme.text} />
              </AnimatedPressable>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 100, height: 100, borderRadius: 32, backgroundColor: theme.accent, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 4, borderColor: theme.background }}>
              {displayProfile.avatar_url ? (
                <Image source={{ uri: displayProfile.avatar_url }} style={{ width: '100%', height: '100%' }} />
              ) : (
                <Text style={{ fontSize: 40, fontWeight: '900', color: theme.accentContrast }}>{displayProfile.full_name?.charAt(0).toUpperCase()}</Text>
              )}
            </View>
            <View style={{ flex: 1, marginLeft: 20 }}>
              <Text style={{ color: theme.text, fontSize: 24, fontWeight: '900' }}>{displayProfile.full_name}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>{displayProfile.email}</Text>
              <View style={{ alignSelf: 'flex-start', backgroundColor: headerOverlay, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 }}>
                <Text style={{ color: theme.text, fontSize: 10, fontWeight: '900', textTransform: 'uppercase' }}>{displayProfile.position}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
        </Animated.View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', paddingHorizontal: 24, marginTop: -20, gap: 16 }}>
          <Animated.View entering={FadeInDown.duration(350).delay(80)} style={{ flex: 1 }}>
            <View style={{ backgroundColor: theme.surface, borderRadius: 24, padding: 16, alignItems: 'center', shadowColor: theme.cardShadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 }}>
              <FontAwesome name="bar-chart" size={20} color={theme.accent} style={{ marginBottom: 8 }} />
              <Text style={{ fontSize: 24, fontWeight: '900', color: theme.text }}>{stats.matchesPlayed}</Text>
              <Text style={{ fontSize: 9, fontWeight: '900', textTransform: 'uppercase', color: theme.textSecondary, marginTop: 4 }}>Matchs Joués</Text>
            </View>
          </Animated.View>
          <Animated.View entering={FadeInDown.duration(350).delay(140)} style={{ flex: 1 }}>
            <View style={{ backgroundColor: theme.surface, borderRadius: 24, padding: 16, alignItems: 'center', shadowColor: theme.cardShadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 }}>
              <FontAwesome name="trophy" size={20} color={theme.warning} style={{ marginBottom: 8 }} />
              <Text style={{ fontSize: 24, fontWeight: '900', color: theme.text }}>{stats.goals}</Text>
              <Text style={{ fontSize: 9, fontWeight: '900', textTransform: 'uppercase', color: theme.textSecondary, marginTop: 4 }}>Buts (est.)</Text>
            </View>
          </Animated.View>
        </View>

        {/* History */}
        <View style={{ paddingHorizontal: 24, marginTop: 32 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ color: theme.text, fontSize: 16, fontWeight: '900', textTransform: 'uppercase' }}>Historique</Text>
          </View>

          {loading ? (
            <ActivityIndicator color={theme.accent} />
          ) : history.length === 0 ? (
            <View style={{ padding: 24, backgroundColor: theme.surface, borderRadius: 24, alignItems: 'center', borderWidth: 1, borderColor: theme.border, borderStyle: 'dashed' }}>
              <Text style={{ color: theme.textSecondary, fontWeight: '700' }}>Aucun match dans l{"'"}historique.</Text>
            </View>
          ) : (
            history.map((match, index) => {
              const date = match.scheduled_at?.toDate ? match.scheduled_at.toDate() : new Date();
              const dateStr = date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
              const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
              return (
                <Animated.View key={match.id} entering={FadeInDown.duration(300).delay(Math.min(index, 8) * 50)}>
                <AnimatedPressable
                  onPress={() => router.push(`/(tabs)/match/${match.id}`)}
                  style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: theme.border }}
                  scaleTo={0.98}
                  haptic={false}
                >
                  <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
                    <FontAwesome name="calendar" size={20} color={theme.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontSize: 14, fontWeight: '900', textTransform: 'uppercase' }} numberOfLines={1}>{match.title}</Text>
                    <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '700' }}>{dateStr} • {timeStr}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', marginLeft: 12 }}>
                    <View style={{ backgroundColor: match.status === 'completed' ? theme.success + '22' : theme.warning + '22', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginBottom: 4 }}>
                       <Text style={{ color: match.status === 'completed' ? theme.success : theme.warning, fontSize: 9, fontWeight: '900', textTransform: 'uppercase' }}>{match.status}</Text>
                    </View>
                    <FontAwesome name="chevron-right" size={16} color={theme.textSecondary} />
                  </View>
                </AnimatedPressable>
                </Animated.View>
              );
            })
          )}
        </View>

        {/* Bouton de déconnexion */}
        <Animated.View entering={FadeIn.duration(350).delay(200)} style={{ paddingHorizontal: 24, marginTop: 40, marginBottom: 40 }}>
          <AnimatedPressable
            onPress={handleLogout}
            scaleTo={0.97}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.red,
              paddingVertical: 18,
              borderRadius: 24,
              shadowColor: theme.red,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.4,
              shadowRadius: 16,
              elevation: 8,
            }}
            accessibilityRole="button"
            accessibilityLabel="Se déconnecter"
          >
            <FontAwesome name="sign-out" size={22} color="#FFFFFF" style={{ marginRight: 12 }} />
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' }}>Se déconnecter</Text>
          </AnimatedPressable>
        </Animated.View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={isEditingProfile} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: theme.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: '900' }}>Modifier le profil</Text>
              <AnimatedPressable
                onPress={() => setIsEditingProfile(false)}
                style={{ padding: 8, backgroundColor: theme.background, borderRadius: 20 }}
                scaleTo={0.9}
                haptic={false}
                accessibilityRole="button"
                accessibilityLabel="Fermer"
              >
                <FontAwesome name="times" size={20} color={theme.text} />
              </AnimatedPressable>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ color: theme.textSecondary, fontWeight: '700', marginBottom: 8, marginLeft: 4 }}>Nom Complet</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                placeholder="Votre nom complet"
                placeholderTextColor={theme.textSecondary + '80'}
                style={{ backgroundColor: theme.background, color: theme.text, padding: 16, borderRadius: 16, fontWeight: '700' }}
              />
            </View>

            <View style={{ marginBottom: 24 }}>
              <Text style={{ color: theme.textSecondary, fontWeight: '700', marginBottom: 8, marginLeft: 4 }}>Position Préférée</Text>
              <TextInput
                value={editPosition}
                onChangeText={setEditPosition}
                placeholder="Ex: Attaquant, Milieu..."
                placeholderTextColor={theme.textSecondary + '80'}
                style={{ backgroundColor: theme.background, color: theme.text, padding: 16, borderRadius: 16, fontWeight: '700' }}
              />
            </View>

            <AnimatedPressable
              onPress={async () => {
                const success = await updateProfile({ full_name: editName, position: editPosition });
                if (success) {
                  setIsEditingProfile(false);
                  Alert.alert('Succès', 'Profil mis à jour !');
                }
              }}
              disabled={isUpdating}
              scaleTo={0.97}
              style={{ backgroundColor: theme.accent, padding: 16, borderRadius: 16, alignItems: 'center' }}
              accessibilityRole="button"
              accessibilityLabel="Enregistrer"
              accessibilityState={{ disabled: isUpdating, busy: isUpdating }}
            >
              {isUpdating ? (
                <ActivityIndicator color={theme.accentContrast} />
              ) : (
                <Text style={{ color: theme.accentContrast, fontWeight: '900', fontSize: 16, textTransform: 'uppercase' }}>Enregistrer</Text>
              )}
            </AnimatedPressable>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
