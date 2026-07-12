import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import { auth, db } from './firebase';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      GoogleSignin.configure({
        webClientId: '838185505851-s29khj134eo0a020bpda9n7q06vci5gl.apps.googleusercontent.com',
      });
    } catch {}
  }, []);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setSession(firebaseUser);
      setUser(firebaseUser);

      if (!firebaseUser) {
        if (isMounted) {
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid));

        if (!isMounted) return;

        if (snap.exists()) {
          setProfile({
            id: snap.id,
            ...snap.data(),
          });
        } else {
          const fallbackProfile = {
            id: firebaseUser.uid,
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            full_name: firebaseUser.displayName ?? 'Utilisateur',
            avatar_url: firebaseUser.photoURL ?? null,
            role: 'player',
            position: 'Attaquant',
            is_active: true,
          };

          await setDoc(doc(db, 'users', firebaseUser.uid), {
            ...fallbackProfile,
            updated_at: serverTimestamp(),
          }, { merge: true });

          if (!isMounted) return;
          setProfile(fallbackProfile);
        }
      } catch (error) {
        if (isMounted) {
          console.error('Failed to load user profile');
          setProfile(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken || userInfo.idToken;

      // L'utilisateur a fermé la fenêtre Google sans choisir de compte.
      if (!idToken) {
        return false;
      }

      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(auth, credential);

      const userRef = doc(db, 'users', userCredential.user.uid);

      await setDoc(userRef, {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        full_name: userCredential.user.displayName ?? 'Utilisateur',
        avatar_url: userCredential.user.photoURL ?? null,
        role: 'player',
        position: 'Attaquant',
        is_active: true,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      }, { merge: true });

      return true;
    } catch (error) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS) {
        // User dismissed the account picker or a sign-in was already underway: not a real error.
        return false;
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        console.log('Google Play Services non disponible');
        return false;
      }
      console.error('Some other error happened', error);
      throw error;
    }
  };

  const refreshProfile = async () => {
    if (!user) return;

    const snap = await getDoc(doc(db, 'users', user.uid));

    if (snap.exists()) {
      setProfile({
        id: snap.id,
        ...snap.data(),
      });
    }
  };

  const logout = async () => {
    await GoogleSignin.signOut();
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        signInWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}