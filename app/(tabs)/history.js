import FontAwesome from '@expo/vector-icons/FontAwesome';
import { StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';

/**
 * Screen: HistoryScreen
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */
/**
 * Screen: HistoryScreen
 * Description: Auto-generated screen component.
 * Author: Automated
 * Created: 2026-07-06
 */
export default function HistoryScreen() {
  const theme = useTheme();
  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <SafeAreaView className="flex-1 px-6">
        <View className="pt-2 pb-4 border-b mb-6" style={{ borderBottomColor: theme.border }}>
          <Text className="text-3xl font-black uppercase tracking-tighter" style={{ color: theme.text }}>HISTORIQUE</Text>
        </View>
        <View className="flex-1 justify-center items-center">
          <View className="w-24 h-24 rounded-full items-center justify-center mb-6" style={{ backgroundColor: theme.surface, borderStyle: 'dashed', borderWidth: 2, borderColor: theme.border }}>
            <FontAwesome name="clock-o" size={40} color={theme.accent} style={{opacity: 0.5}} />
          </View>
          <Text className="font-black uppercase text-xl" style={{ color: theme.text }}>AUCUN MATCH PASSÉ</Text>
          <Text className="text-center mt-2 px-10" style={{ color: theme.textSecondary }}>
            {"Vos statistiques de déploiement et l'historique des batailles apparaîtront ici."}
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
