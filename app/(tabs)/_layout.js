import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Platform, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';

/**
 * Screen: TabLayout
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */
export default function TabLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  
  // Responsive sizing based on screen dimensions
  const isLandscape = width > height;
  const isSmallPhone = width < 375;
  const isMediumPhone = width >= 375 && width < 430;
  const isLargePhone = width >= 430;
  
  // Calculate responsive values
  const iconSize = isSmallPhone ? 16 : isMediumPhone ? 18 : 20;
  const fontSize = isSmallPhone ? 7 : isMediumPhone ? 8 : 9;
  const tabBarHeight = isLandscape ? 45 : isSmallPhone ? 50 : 55;
  const createButtonSize = isSmallPhone ? 56 : isMediumPhone ? 64 : 72;
  const createIconSize = isSmallPhone ? 28 : isMediumPhone ? 36 : 42;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.6)',
        tabBarLabelStyle: {
          fontSize: fontSize,
          fontWeight: '900',
          textTransform: 'uppercase',
          marginBottom: isSmallPhone ? 1 : 2,
        },
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: Platform.OS === 'ios' ? 'transparent' : '#237D2C',
          borderTopWidth: 0,
          elevation: 0,
          height: tabBarHeight + insets.bottom,
          paddingBottom: Math.max(insets.bottom, isLandscape ? 3 : 5),
          paddingTop: isLandscape ? 3 : 5,
        },
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView intensity={100} tint="dark" style={{ flex: 1, backgroundColor: 'rgba(35, 125, 44, 0.85)', borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' }} />
          ) : (
            <View style={{ flex: 1, backgroundColor: '#237D2C', borderTopLeftRadius: 30, borderTopRightRadius: 30, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' }} />
          ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'ACCUEIL',
          tabBarIcon: ({ color }) => <FontAwesome name="home" size={iconSize} color={color} />,
        }}
      />
      <Tabs.Screen
        name="stadiums"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: 'MATCHS',
          tabBarIcon: ({ color }) => <FontAwesome name="list" size={iconSize} color={color} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'CRÉER',
          tabBarStyle: { display: 'none' },
          tabBarIcon: ({ color }) => (
            <View 
              style={{
                width: createButtonSize,
                height: createButtonSize,
                borderRadius: createButtonSize / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#131f00',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 3,
                elevation: 5,
                bottom: 5,
              }}
            >
              <FontAwesome name="plus-circle" size={createIconSize} color="#C4F26B" />
            </View>
          ),
          tabBarLabel: () => null,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'CHAT',
          tabBarIcon: ({ color }) => <FontAwesome name="comments" size={iconSize} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'JOUEUR',
          tabBarIcon: ({ color }) => <FontAwesome name="user" size={iconSize} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="match/[id]"
        options={{
          href: null,
          tabBarStyle: { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="my-matches"
        options={{
          href: null,
          tabBarStyle: { display: 'none' },
        }}
      />
    </Tabs>
  );
}
