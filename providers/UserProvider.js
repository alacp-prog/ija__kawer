import { createContext, useContext, useState } from 'react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { useAuth } from './AuthProvider';
import { Alert } from 'react-native';

const UserContext = createContext({});

export const useUser = () => useContext(UserContext);

export function UserProvider({ children }) {
  const { user, refreshProfile } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);

  const updateProfile = async (profileData) => {
    if (!user) {
      Alert.alert('Erreur', 'Vous devez être connecté.');
      return false;
    }

    setIsUpdating(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        ...profileData,
        updated_at: serverTimestamp()
      });
      
      // Mettre à jour le profil localement dans AuthProvider
      await refreshProfile();
      return true;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du profil:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil.');
      return false;
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <UserContext.Provider
      value={{
        updateProfile,
        isUpdating
      }}
    >
      {children}
    </UserContext.Provider>
  );
}
