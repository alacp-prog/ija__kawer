import FontAwesome from '@expo/vector-icons/FontAwesome';
import {
  Image,
  StatusBar,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';

export default function ChatScreen() {
  const theme = useTheme();

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <SafeAreaView style={{ backgroundColor: theme.surface }} edges={['top']}>
        <View className="px-6 pt-2 pb-4 border-b flex-row justify-between items-center" style={{ backgroundColor: theme.surface, borderBottomColor: theme.border }}>
          <View className="flex-row items-center gap-3">
            <Image source={require('../../assets/images/logoo.png')} style={{ width: 32, height: 32, resizeMode: 'contain' }} />
            <Text className="text-xl font-black uppercase tracking-tighter mt-1" style={{ color: theme.text }}>VESTIAIRE</Text>
          </View>
        </View>
      </SafeAreaView>

      <View className="flex-1 items-center justify-center px-10">
        <View 
          className="w-24 h-24 rounded-[40px] items-center justify-center mb-8 shadow-2xl" 
          style={{ backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }}
        >
          <FontAwesome name="comments" size={40} color={theme.textSecondary} />
        </View>
        
        <Text className="text-2xl font-black text-center mb-4 uppercase italic tracking-tighter" style={{ color: theme.text }}>
          Service Indisponible
        </Text>
        
        <Text className="text-center leading-6 font-bold" style={{ color: theme.textSecondary }}>
          Le service de chat (Vestiaire) est actuellement en maintenance pour amélioration. {'\n\n'}
          Revenez très bientôt pour discuter avec vos coéquipiers !
        </Text>
      </View>
    </View>
  );
}
