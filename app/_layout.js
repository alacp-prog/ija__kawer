import { Stack } from 'expo-router';
import '../global.css';
import { AuthProvider } from '../providers/AuthProvider';
import { MatchProvider } from '../providers/MatchProvider';
import { UserProvider } from '../providers/UserProvider';

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(admin)" options={{ headerShown: false }} />
    </Stack>
  );
}

/**
 * Screen: RootLayout
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */
export default function RootLayout() {
  return (
    <AuthProvider>
      <UserProvider>
        <MatchProvider>
          <RootLayoutNav />
        </MatchProvider>
      </UserProvider>
    </AuthProvider>
  );
}
