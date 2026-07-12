import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, Share, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../providers/AuthProvider';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../../providers/firebase';
import { useMatches } from '../../../providers/MatchProvider';

export default function MatchDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const theme = useTheme();
  const { joinMatch, leaveMatch, deleteMatch, leaveWaitingList } = useMatches();
  const [match, setMatch] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [waitingList, setWaitingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [myParticipantDocId, setMyParticipantDocId] = useState(null);

  useEffect(() => {
    if (!id || !user) return;

    // Listen to match document
    const matchRef = doc(db, 'matches', id);
    const unsubscribeMatch = onSnapshot(matchRef, async (matchSnap) => {
      if (matchSnap.exists()) {
        const matchData = { id: matchSnap.id, ...matchSnap.data() };
        
        // Fetch stadium data if stadium_id exists
        if (matchData.stadium_id) {
            try {
                const stadiumRef = doc(db, 'stadiums', matchData.stadium_id);
                const stadiumSnap = await getDoc(stadiumRef);
                if (stadiumSnap.exists()) {
                    matchData.stadiums = stadiumSnap.data();
                }
            } catch (e) { console.error('Stadium fetch err:', e); }
        }
        setMatch(matchData);
      } else {
        setMatch(null);
      }
      setLoading(false);
    });

    // Listen to participants
    const q = query(collection(db, 'match_players'), where('match_id', '==', id));
    const unsubscribePlayers = onSnapshot(q, async (snap) => {
      const parts = [];
      let myDoc = null;
      for (const d of snap.docs) {
        const pData = d.data();
        if (pData.user_id === user?.uid) {
           myDoc = d.id;
        }
        // Fetch user profile
        try {
            const userRef = doc(db, 'users', pData.user_id);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                pData.profiles = userSnap.data();
            }
        } catch (e) {}
        parts.push({ id: d.id, ...pData });
      }
      setParticipants(parts);
      setMyParticipantDocId(myDoc);
    });

    // Listen to waiting list
    const wq = query(collection(db, 'match_waiting_list'), where('match_id', '==', id));
    const unsubscribeWaiting = onSnapshot(wq, async (snap) => {
      const waiting = [];
      for (const d of snap.docs) {
        const wData = d.data();
        try {
            const userRef = doc(db, 'users', wData.user_id);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                wData.profiles = userSnap.data();
            }
        } catch (e) {}
        waiting.push({ id: d.id, ...wData });
      }
      waiting.sort((a, b) => (a.position || 0) - (b.position || 0));
      setWaitingList(waiting);
    });

    return () => {
      unsubscribeMatch();
      unsubscribePlayers();
      unsubscribeWaiting();
    };
  }, [id, user]);

  const handleJoin = async () => {
    if (!user) {
      Alert.alert('Connexion requise', 'Vous devez être connecté pour rejoindre un match.');
      return;
    }

    if (myParticipantDocId) {
      Alert.alert('Déjà inscrit', 'Vous participez déjà à ce match.');
      return;
    }

    setJoining(true);
    try {
      await joinMatch(id, match.current_count || 0, match.max_players);
      const isStillFull = (match.current_count || 0) >= match.max_players;
      if (isStillFull) {
        Alert.alert('File d\'attente', 'Le match est complet. Vous avez été ajouté à la file d\'attente (position ' + (waitingList.length + 1) + '/4).');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Erreur', err.message || 'Impossible de rejoindre le match.');
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async () => {
    if (!user || !myParticipantDocId) return;

    if (match?.organizer_id === user.uid) {
      Alert.alert(
        'Action impossible',
        'Vous êtes l\'organisateur de ce match. Supprimez le match si vous souhaitez l\'annuler.'
      );
      return;
    }

    Alert.alert(
      'Quitter le match',
      'Êtes-vous sûr de vouloir vous désinscrire de ce match ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          style: 'destructive',
          onPress: async () => {
            setJoining(true);
            try {
              await leaveMatch(id, myParticipantDocId, match.current_count || 1);
            } catch (err) {
              console.error(err);
              Alert.alert('Erreur', 'Impossible de quitter le match.');
            } finally {
              setJoining(false);
            }
          },
        },
      ]
    );
  };

  const handleLeaveWaiting = async () => {
    if (!user) return;
    const myWaitDoc = waitingList.find(w => w.user_id === user.uid);
    if (!myWaitDoc) return;

    Alert.alert(
      'Quitter la file d\'attente',
      'Êtes-vous sûr de vouloir quitter la file d\'attente ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          style: 'destructive',
          onPress: async () => {
            setJoining(true);
            try {
              await leaveWaitingList(id, myWaitDoc.id);
            } catch (err) {
              console.error(err);
              Alert.alert('Erreur', 'Impossible de quitter la file d\'attente.');
            } finally {
              setJoining(false);
            }
          },
        },
      ]
    );
  };

  const handleShare = async () => {
    if (!match) return;
    const date = match.scheduled_at?.toDate ? match.scheduled_at.toDate() : new Date();
    const dateStr = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const lieu = match.location || match.stadiums?.location || 'Lieu non spécifié';
    const titre = match.title || match.stadiums?.name || 'Match de Football';
    const code = match.join_code || '----';

    try {
      await Share.share({
        title: `Match · ${titre}`,
        message:
          `⚽ ${titre}\n` +
          `📅 ${dateStr} à ${timeStr}\n` +
          `📍 ${lieu}\n` +
          `👥 ${match.current_count ?? 0}/${match.max_players} joueurs\n\n` +
          `Rejoins le match avec le code : ${code}`,
      });
    } catch (err) {}
  };

  const handleDeleteMatch = async () => {
    Alert.alert(
      'Supprimer le match',
      'Êtes-vous sûr de vouloir supprimer définitivement ce match ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await deleteMatch(id);
              // Note: idealement on supprime aussi les match_players associés avec une cloud function
              Alert.alert('Succès', 'Match supprimé avec succès.');
              router.replace('/(tabs)/matches');
            } catch (err) {
              console.error(err);
              Alert.alert('Erreur', 'Impossible de supprimer le match.');
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: theme.background }}>
        <ActivityIndicator color={theme.success} size="large" />
      </View>
    );
  }

  if (!match) {
    return (
      <View className="flex-1 items-center justify-center px-6" style={{ backgroundColor: theme.background }}>
        <Text className="text-xl font-bold mb-2" style={{ color: theme.text }}>Match introuvable</Text>
        <Text className="text-center mb-6" style={{ color: theme.textSecondary }}>{"Ce match n'existe pas ou a été supprimé."}</Text>
        <TouchableOpacity className="rounded-2xl px-6 py-3" style={{ backgroundColor: theme.success }} onPress={() => router.back()}>
          <Text className="text-white font-bold">Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isCreator = match?.organizer_id === user?.uid;
  const date = match.scheduled_at?.toDate ? match.scheduled_at.toDate() : new Date(match.scheduled_at || Date.now());
  const dateStr = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const spotsLeft = match.max_players - participants.length;
  const isFull = spotsLeft <= 0;
  const isJoined = !!myParticipantDocId;
  const myWaitingDoc = waitingList.find(w => w.user_id === user?.uid);
  const isInWaitingList = !!myWaitingDoc;
  const myWaitingPosition = myWaitingDoc?.position || 0;

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? "light-content" : "dark-content"} />

      <SafeAreaView className="flex-1">
        <View className="px-6 pt-2 pb-4 flex-row justify-between items-center" style={{ backgroundColor: theme.surface, borderBottomWidth: 1, borderBottomColor: theme.border }}>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: '#237D2C' }} onPress={() => router.push('/(tabs)/matches')}>
              <FontAwesome name="chevron-left" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text className="text-l font-black uppercase italic tracking-tighter" style={{ color: theme.text }}>DÉTAILS DU MATCH</Text>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: '#237D2C' }} onPress={handleShare}>
              <FontAwesome name="share" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView className="flex-1" style={{ backgroundColor: theme.background }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          <View className="px-6 pt-8">
            <View className="mb-8">
              <View className="flex-row items-center mb-2">
                <View className="px-3 py-1 rounded-lg border flex-row items-center" style={{ backgroundColor: theme.surfaceSecondary, borderColor: theme.border }}>
                  <Text className="font-black text-[10px] uppercase italic" style={{ color: theme.textSecondary }}>⚽ {match.format || '5v5'}</Text>
                  <View className="w-[1px] h-3 mx-2" style={{ backgroundColor: theme.border }} />
                  <Text className="font-black text-[10px] uppercase italic" style={{ color: theme.accent }}>{participants.length} / {match.max_players} Joueurs</Text>
                </View>
              </View>
              <View className="flex-row justify-between items-start">
                <View className="flex-1 mr-4">
                  <Text className="text-4xl font-black italic uppercase tracking-tighter leading-tight" style={{ color: theme.text }}>
                    {match.title || match.stadiums?.name || 'MATCH AMICAL'}
                  </Text>
                </View>
                {isCreator && (
                  <View className="flex-row gap-2 mt-2">
                    <TouchableOpacity className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: '#237D2C' }} onPress={() => router.push({ pathname: '/(tabs)/create', params: { editId: id } })}>
                      <FontAwesome name="pencil" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: theme.red }} onPress={handleDeleteMatch}>
                      <FontAwesome name="trash" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>

            <View className="flex-row items-center justify-between rounded-3xl border mb-8 overflow-hidden" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
              <View className="flex-1 p-4 items-center">
                <FontAwesome name="calendar" size={14} color={theme.success} className="mb-1" />
                <Text className="text-[9px] font-black uppercase tracking-wider mb-0.5" style={{ color: theme.textSecondary }}>DATE</Text>
                <Text className="font-bold text-xs capitalize" style={{ color: theme.text }}>{dateStr.split(' ')[0]}</Text>
              </View>
              <View className="w-[1px] h-10" style={{ backgroundColor: theme.border }} />
              <View className="flex-1 p-4 items-center">
                <FontAwesome name="clock-o" size={14} color={theme.warning} className="mb-1" />
                <Text className="text-[9px] font-black uppercase tracking-wider mb-0.5" style={{ color: theme.textSecondary }}>HEURE</Text>
                <Text className="font-bold text-xs" style={{ color: theme.text }}>{timeStr}</Text>
              </View>
              <View className="w-[1px] h-10" style={{ backgroundColor: theme.border }} />
              <View className="flex-1 p-4 items-center">
                <FontAwesome name="users" size={14} color={theme.info} className="mb-1" />
                <Text className="text-[9px] font-black uppercase tracking-wider mb-0.5" style={{ color: theme.textSecondary }}>FORMAT</Text>
                <Text className="font-bold text-xs" style={{ color: theme.text }}>{match.format || '5v5'}</Text>
              </View>
            </View>

            <View className="mb-8 p-5 rounded-3xl border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
              <View className="flex-row items-center mb-4">
                <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3" style={{ backgroundColor: theme.info + '15' }}>
                  <FontAwesome name="map-marker" size={20} color={theme.info} />
                </View>
                <View className="flex-1">
                  <Text className="text-[10px] font-black uppercase tracking-widest mb-0.5" style={{ color: theme.textSecondary }}>LOCALISATION</Text>
                  <Text className="font-black text-lg italic uppercase tracking-tighter" style={{ color: theme.text }}>{match.stadiums?.name}</Text>
                </View>
              </View>
              <View className="h-[1px] w-full mb-4" style={{ backgroundColor: theme.border }} />
              <View className="flex-row justify-between items-center">
                <Text className="text-sm flex-1 mr-4" style={{ color: theme.textSecondary }}>{match.location || match.stadiums?.location || 'Lieu non spécifié'}</Text>
                <TouchableOpacity className="bg-white/5 px-4 py-2 rounded-xl border border-white/10">
                  <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: theme.text }}>Itinéraire</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View className="mb-8">
              <View className="flex-row justify-between items-end mb-3">
                <View>
                  <Text className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: theme.textSecondary }}>DISPONIBILITÉ</Text>
                  <Text className="text-xl font-black" style={{ color: theme.text }}>
                    {participants.length} <Text className="text-sm font-normal" style={{ color: theme.textSecondary }}>/ {match.max_players} JOUEURS</Text>
                  </Text>
                </View>
                <Text className="font-bold" style={{ color: theme.success }}>
                  {isFull ? 'COMPLET' : `${spotsLeft} PLACES LIBRES`}
                </Text>
              </View>
              <View className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: theme.border }}>
                <LinearGradient
                  colors={[theme.success, theme.success + 'CC']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  className="h-full rounded-full"
                  style={{ width: `${Math.min((participants.length / match.max_players) * 100, 100)}%` }}
                />
              </View>
            </View>

            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: theme.textSecondary }}>JOUEURS INSCRITS</Text>
            </View>

            {participants.length > 0 ? (
              <View className="rounded-[32px] border overflow-hidden mb-8" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                {participants.map((item, idx) => (
                  <View key={item.id}>
                    <View className="flex-row items-center p-4">
                      <View className="w-12 h-12 rounded-2xl items-center justify-center mr-4 overflow-hidden border border-white/5" style={{ backgroundColor: theme.success + '15' }}>
                        {item.profiles?.avatar_url ? (
                          <Image source={{ uri: item.profiles.avatar_url }} className="w-full h-full" />
                        ) : (
                          <Text className="text-xl font-black italic" style={{ color: theme.success }}>
                            {item.profiles?.full_name?.charAt(0) || '?'}
                          </Text>
                        )}
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center mb-0.5">
                          <Text className="font-black text-base uppercase italic tracking-tighter" style={{ color: theme.text }}>
                            {item.profiles?.full_name || 'JOUEUR ANONYME'}
                          </Text>
                          {item.user_id === match.organizer_id && (
                            <View className="bg-yellow-500/10 px-2 py-0.5 rounded-lg ml-2 border border-yellow-500/20">
                              <Text className="text-yellow-500 text-[8px] font-black uppercase">ORGA</Text>
                            </View>
                          )}
                        </View>
                        <View className="flex-row items-center">
                          <Text className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.textSecondary }}>
                            {item.profiles?.position || 'JOUEUR'}
                          </Text>
                        </View>
                      </View>
                      {(item.user_id === user?.uid && item.user_id !== match.organizer_id) && (
                        <TouchableOpacity onPress={handleLeave} disabled={joining} className="w-10 h-10 rounded-2xl items-center justify-center border border-red-500/20" style={{ backgroundColor: theme.error + '10' }}>
                          <FontAwesome name="trash" size={18} color={theme.error} />
                        </TouchableOpacity>
                      )}
                    </View>
                    {idx < participants.length - 1 && (
                      <View className="h-[1px] mx-4" style={{ backgroundColor: theme.border }} />
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View className="p-12 rounded-[40px] border border-dashed items-center justify-center mb-8" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                <FontAwesome name="users" size={32} color={theme.border} className="mb-3" />
                <Text className="font-bold text-center italic" style={{ color: theme.textSecondary }}>EN ATTENTE DE JOUEURS...</Text>
              </View>
            )}

            {/* FILE D'ATTENTE */}
            <View className="flex-row justify-between items-center mb-4 mt-2">
              <View className="flex-row items-center">
                <FontAwesome name="clock-o" size={12} color={theme.warning} style={{ marginRight: 8 }} />
                <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: theme.warning }}>{"FILE D'ATTENTE"}</Text>
              </View>
              <Text className="text-[10px] font-bold" style={{ color: theme.textSecondary }}>{waitingList.length}/4</Text>
            </View>

            <View className="rounded-[32px] border overflow-hidden mb-8" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
              {Array.from({ length: 4 }).map((_, idx) => {
                const waiter = waitingList[idx];
                const isMySpot = waiter && waiter.user_id === user?.uid;
                return (
                  <View key={idx}>
                    <View className="flex-row items-center p-4">
                      <View className="w-10 h-10 rounded-2xl items-center justify-center mr-4" style={{
                        backgroundColor: waiter ? (isMySpot ? theme.warning + '20' : theme.surfaceSecondary) : theme.background,
                        borderWidth: waiter ? 0 : 1,
                        borderColor: theme.border,
                        borderStyle: waiter ? 'solid' : 'dashed',
                      }}>
                        {waiter ? (
                          waiter.profiles?.avatar_url ? (
                            <Image source={{ uri: waiter.profiles.avatar_url }} className="w-full h-full rounded-2xl" />
                          ) : (
                            <Text className="text-sm font-black italic" style={{ color: isMySpot ? theme.warning : theme.textSecondary }}>
                              {waiter.profiles?.full_name?.charAt(0) || '?'}
                            </Text>
                          )
                        ) : (
                          <Text className="text-xs font-bold" style={{ color: theme.border }}>#{idx + 1}</Text>
                        )}
                      </View>
                      <View className="flex-1">
                        {waiter ? (
                          <>
                            <View className="flex-row items-center mb-0.5">
                              <Text className="font-black text-sm uppercase italic tracking-tighter" style={{ color: isMySpot ? theme.warning : theme.text }}>
                                {waiter.profiles?.full_name || 'JOUEUR ANONYME'}
                              </Text>
                              {isMySpot && (
                                <View className="bg-yellow-500/10 px-2 py-0.5 rounded-lg ml-2 border border-yellow-500/20">
                                  <Text className="text-yellow-500 text-[8px] font-black uppercase">VOUS</Text>
                                </View>
                              )}
                            </View>
                            <Text className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.textSecondary }}>
                              POSITION #{waiter.position}
                            </Text>
                          </>
                        ) : (
                          <Text className="text-sm font-bold italic" style={{ color: theme.border }}>Place disponible</Text>
                        )}
                      </View>
                      {isMySpot && (
                        <TouchableOpacity onPress={handleLeaveWaiting} disabled={joining} className="w-10 h-10 rounded-2xl items-center justify-center border border-red-500/20" style={{ backgroundColor: theme.error + '10' }}>
                          <FontAwesome name="times" size={16} color={theme.error} />
                        </TouchableOpacity>
                      )}
                    </View>
                    {idx < 3 && (
                      <View className="h-[1px] mx-4" style={{ backgroundColor: theme.border }} />
                    )}
                  </View>
                );
              })}
            </View>

            {match.description && (
              <View className="mb-8 p-6 rounded-3xl border" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
                <Text className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: theme.textSecondary }}>À SAVOIR</Text>
                <View className="h-[1px] w-full mb-4" style={{ backgroundColor: theme.border }} />
                <Text className="leading-6 italic" style={{ color: theme.textSecondary }}>{match.description}</Text>
              </View>
            )}

            {isCreator && isJoined ? (
              <View className="h-16 rounded-3xl items-center justify-center mb-4 border" style={{ backgroundColor: theme.surfaceSecondary, borderColor: theme.border }}>
                <View className="flex-row items-center">
                  <FontAwesome name="star" size={16} color={theme.textSecondary} className="mr-2" />
                  <Text className="font-black text-l uppercase italic tracking-tighter" style={{ color: theme.textSecondary }}>
                    VOUS ORGANISEZ CE MATCH
                  </Text>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                className="h-16 rounded-3xl items-center justify-center shadow-2xl shadow-black mb-4"
                style={{
                  backgroundColor: isJoined ? theme.surfaceSecondary : (isInWaitingList ? theme.warning : (isFull ? theme.surfaceSecondary : theme.success)),
                  borderWidth: isJoined || isInWaitingList ? 1 : 0,
                  borderColor: isJoined ? theme.error + '50' : (isInWaitingList ? theme.warning + '50' : 'transparent'),
                  elevation: 8
                }}
                onPress={isJoined ? handleLeave : (isInWaitingList ? handleLeaveWaiting : handleJoin)}
                disabled={joining}
              >
                {joining ? (
                  <ActivityIndicator color={isJoined ? theme.error : "#000"} />
                ) : (
                  <View className="flex-row items-center">
                    {isJoined ? (
                      <FontAwesome name="times" size={20} color={theme.error} className="mr-2" />
                    ) : isInWaitingList ? (
                      <FontAwesome name="clock-o" size={18} color={theme.warning} className="mr-2" />
                    ) : (
                      !isFull && <FontAwesome name="check" size={20} color="#000" className="mr-2" />
                    )}
                    <Text className="font-black text-l uppercase italic tracking-tighter" style={{
                      color: isJoined ? theme.error : (isInWaitingList ? theme.warning : (isFull ? theme.textSecondary : '#000'))
                    }}>
                      {isJoined ? 'QUITTER LE MATCH' : (isInWaitingList ? `POSITION #${myWaitingPosition} — QUITTER LA FILE` : (isFull ? 'REJOINDRE LA FILE D\'ATTENTE' : 'REJOINDRE LE MATCH'))}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
