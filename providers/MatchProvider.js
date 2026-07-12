import { createContext, useContext, useEffect, useState } from 'react';
import { 
  addDoc, 
  collection, 
  deleteDoc, 
  doc, 
  getDocs,
  onSnapshot, 
  orderBy,
  query, 
  serverTimestamp, 
  updateDoc, 
  where 
} from 'firebase/firestore';
import { db } from './firebase';
import { useAuth } from './AuthProvider';

const MatchContext = createContext({});

export const useMatches = () => useContext(MatchContext);

const MAX_WAITING_LIST = 4;

export const generateJoinCode = () => String(Math.floor(1000 + Math.random() * 9000));

export function MatchProvider({ children }) {
  const { user } = useAuth();
  
  const [allMatches, setAllMatches] = useState([]);
  const [myParticipations, setMyParticipations] = useState([]);
  const [myWaitingList, setMyWaitingList] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(true);

  // Écouter tous les matchs actifs
  useEffect(() => {
    if (!user) {
      setAllMatches([]);
      setLoadingMatches(false);
      return;
    }

    setLoadingMatches(true);
    const unsubscribe = onSnapshot(collection(db, 'matches'), (snapshot) => {
      const data = snapshot.docs
        .filter(doc => !doc.id.startsWith('_'))
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(match => ['pending', 'confirmed'].includes(match.status))
        .sort((a, b) => {
          const dateA = a.scheduled_at?.toDate ? a.scheduled_at.toDate() : new Date(a.scheduled_at || 0);
          const dateB = b.scheduled_at?.toDate ? b.scheduled_at.toDate() : new Date(b.scheduled_at || 0);
          return dateA.getTime() - dateB.getTime();
        });
        
      setAllMatches(data);
      setLoadingMatches(false);
    }, (error) => {
      console.error('Matches listener error:', error);
      setLoadingMatches(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Écouter les participations de l'utilisateur
  useEffect(() => {
    if (!user) {
      setMyParticipations([]);
      return;
    }

    const q = query(collection(db, 'match_players'), where('user_id', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const parts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMyParticipations(parts);
    }, (error) => {
      console.error('Match players listener error:', error);
    });

    return () => unsubscribe();
  }, [user]);

  // Écouter la file d'attente de l'utilisateur
  useEffect(() => {
    if (!user) {
      setMyWaitingList([]);
      return;
    }

    const q = query(collection(db, 'match_waiting_list'), where('user_id', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const waiting = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMyWaitingList(waiting);
    }, (error) => {
      console.error('Waiting list listener error:', error);
    });

    return () => unsubscribe();
  }, [user]);

  // Calculer les matchs auxquels l'utilisateur participe (organisateur ou inscrit)
  const myMatches = allMatches.filter(match => {
    const isOrganizer = match.organizer_id === user?.uid;
    const isParticipant = myParticipations.some(p => p.match_id === match.id);
    return isOrganizer || isParticipant;
  });

  // Trouver un match à partir de son code de rejoin (4 chiffres)
  const findMatchByCode = async (code) => {
    const q = query(collection(db, 'matches'), where('join_code', '==', code));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() };
  };

  // Créer un match et y inscrire le créateur
  const createMatch = async (matchData) => {
    if (!user) throw new Error('Utilisateur non connecté');
    
    matchData.created_at = serverTimestamp();
    matchData.current_count = 1; // Le créateur participe par défaut
    matchData.waiting_count = 0;
    matchData.join_code = generateJoinCode();
    
    const docRef = await addDoc(collection(db, 'matches'), matchData);
    
    // Inscrire le créateur automatiquement
    await addDoc(collection(db, 'match_players'), {
      match_id: docRef.id,
      user_id: user.uid,
      status: 'confirmed',
      joined_at: serverTimestamp(),
    });
    
    return docRef.id;
  };

  // Mettre à jour un match
  const updateMatch = async (matchId, matchData) => {
    if (!user) throw new Error('Utilisateur non connecté');
    await updateDoc(doc(db, 'matches', matchId), matchData);
  };

  // Supprimer un match
  const deleteMatch = async (matchId) => {
    if (!user) throw new Error('Utilisateur non connecté');
    await deleteDoc(doc(db, 'matches', matchId));
  };

  // Rejoindre un match (ou la file d'attente si complet)
  const joinMatch = async (matchId, currentCount, maxPlayers) => {
    console.log(`[MatchProvider] Tentative de rejoindre le match ${matchId} (count: ${currentCount}/${maxPlayers})`);
    if (!user) throw new Error('Utilisateur non connecté');

    // Vérifier si déjà dans la file d'attente
    const waitingQuery = query(
      collection(db, 'match_waiting_list'),
      where('match_id', '==', matchId),
      where('user_id', '==', user.uid)
    );
    const waitingSnap = await getDocs(waitingQuery);
    if (!waitingSnap.empty) {
      throw new Error('Vous êtes déjà dans la file d\'attente');
    }

    // Vérifier si déjà inscrit comme joueur
    const playerQuery = query(
      collection(db, 'match_players'),
      where('match_id', '==', matchId),
      where('user_id', '==', user.uid)
    );
    const playerSnap = await getDocs(playerQuery);
    if (!playerSnap.empty) {
      throw new Error('Vous participez déjà à ce match');
    }

    if (currentCount < maxPlayers) {
      // Match encore disponible → inscrire directement
      console.log(`[MatchProvider] 1. Création de l'inscription dans match_players...`);
      await addDoc(collection(db, 'match_players'), {
        match_id: matchId,
        user_id: user.uid,
        status: 'confirmed',
        joined_at: serverTimestamp()
      });

      console.log(`[MatchProvider] 2. Mise à jour de current_count dans matches...`);
      await updateDoc(doc(db, 'matches', matchId), {
        current_count: currentCount + 1
      });
      console.log(`[MatchProvider] Succès : match rejoint !`);
    } else {
      // Match complet → ajouter à la file d'attente (max 4)
      const waitQuery = query(
        collection(db, 'match_waiting_list'),
        where('match_id', '==', matchId),
        orderBy('position', 'asc')
      );
      const waitSnap = await getDocs(waitQuery);
      const currentWaiting = waitSnap.docs.map(d => d.data());

      if (currentWaiting.length >= MAX_WAITING_LIST) {
        throw new Error('La file d\'attente est complète (4 joueurs maximum)');
      }

      const nextPosition = currentWaiting.length + 1;
      console.log(`[MatchProvider] Ajout à la file d'attente position ${nextPosition}...`);
      await addDoc(collection(db, 'match_waiting_list'), {
        match_id: matchId,
        user_id: user.uid,
        position: nextPosition,
        joined_at: serverTimestamp()
      });

      await updateDoc(doc(db, 'matches', matchId), {
        waiting_count: currentWaiting.length + 1
      });

      console.log(`[MatchProvider] Succès : ajouté à la file d'attente !`);
    }
  };

  // Quitter un match (avec promotion automatique de la file d'attente)
  const leaveMatch = async (matchId, participantDocId, currentCount) => {
    console.log(`[MatchProvider] Tentative de quitter le match ${matchId} (participantDoc: ${participantDocId})`);
    if (!user) throw new Error('Utilisateur non connecté');
    
    console.log(`[MatchProvider] 1. Suppression de l'inscription dans match_players...`);
    await deleteDoc(doc(db, 'match_players', participantDocId));
    
    const newCount = Math.max(0, currentCount - 1);
    console.log(`[MatchProvider] 2. Mise à jour de current_count dans matches...`);
    await updateDoc(doc(db, 'matches', matchId), {
      current_count: newCount
    });

    // Promouvoir le premier de la file d'attente
    const waitQuery = query(
      collection(db, 'match_waiting_list'),
      where('match_id', '==', matchId),
      orderBy('position', 'asc')
    );
    const waitSnap = await getDocs(waitQuery);
    if (!waitSnap.empty) {
      const firstDoc = waitSnap.docs[0];
      const firstData = firstDoc.data();

      // Ajouter comme joueur
      await addDoc(collection(db, 'match_players'), {
        match_id: matchId,
        user_id: firstData.user_id,
        status: 'confirmed',
        joined_at: serverTimestamp()
      });

      // Supprimer de la file d'attente
      await deleteDoc(doc(db, 'match_waiting_list', firstDoc.id));

      // Réorganiser les positions
      for (let i = 1; i < waitSnap.docs.length; i++) {
        await updateDoc(doc(db, 'match_waiting_list', waitSnap.docs[i].id), {
          position: i
        });
      }

      // Mettre à jour le compteur
      const remainingWaiting = waitSnap.docs.length - 1;
      await updateDoc(doc(db, 'matches', matchId), {
        current_count: newCount + 1,
        waiting_count: remainingWaiting
      });

      console.log(`[MatchProvider] Joueur promu de la file d'attente !`);
    }

    console.log(`[MatchProvider] Succès : match quitté !`);
  };

  // Rejoindre la file d'attente directement
  const joinWaitingList = async (matchId) => {
    if (!user) throw new Error('Utilisateur non connecté');

    const waitQuery = query(
      collection(db, 'match_waiting_list'),
      where('match_id', '==', matchId),
      orderBy('position', 'asc')
    );
    const waitSnap = await getDocs(waitQuery);

    if (waitSnap.docs.length >= MAX_WAITING_LIST) {
      throw new Error('La file d\'attente est complète');
    }

    // Vérifier si déjà dans la file
    const existing = waitSnap.docs.find(d => d.data().user_id === user.uid);
    if (existing) {
      throw new Error('Vous êtes déjà dans la file d\'attente');
    }

    const nextPosition = waitSnap.docs.length + 1;
    await addDoc(collection(db, 'match_waiting_list'), {
      match_id: matchId,
      user_id: user.uid,
      position: nextPosition,
      joined_at: serverTimestamp()
    });

    await updateDoc(doc(db, 'matches', matchId), {
      waiting_count: nextPosition
    });
  };

  // Quitter la file d'attente
  const leaveWaitingList = async (matchId, docId) => {
    if (!user) throw new Error('Utilisateur non connecté');

    await deleteDoc(doc(db, 'match_waiting_list', docId));

    // Réorganiser les positions
    const waitQuery = query(
      collection(db, 'match_waiting_list'),
      where('match_id', '==', matchId),
      orderBy('position', 'asc')
    );
    const waitSnap = await getDocs(waitQuery);

    for (let i = 0; i < waitSnap.docs.length; i++) {
      await updateDoc(doc(db, 'match_waiting_list', waitSnap.docs[i].id), {
        position: i + 1
      });
    }

    await updateDoc(doc(db, 'matches', matchId), {
      waiting_count: waitSnap.docs.length
    });
  };

  return (
    <MatchContext.Provider
      value={{
        allMatches,
        myMatches,
        myParticipations,
        myWaitingList,
        loadingMatches,
        findMatchByCode,
        createMatch,
        updateMatch,
        deleteMatch,
        joinMatch,
        leaveMatch,
        joinWaitingList,
        leaveWaitingList,
      }}
    >
      {children}
    </MatchContext.Provider>
  );
}
