import { LinearGradient } from 'expo-linear-gradient';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Dimensions,
  StatusBar,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import AnimatedPressable from '../../components/AnimatedPressable';
import { useTheme } from '../../hooks/useTheme';

const { width: screenW } = Dimensions.get('window');

const slides = [
  {
    id: 1,
    icon: 'map-marker',
    title: 'Trouve des matchs près de toi',
    subtitle: 'Découvre des parties de football organisées autour de toi et rejoins la communauté locale.',
    color: '#C4F26B',
  },
  {
    id: 2,
    icon: 'users',
    title: 'Crée ta propre équipe',
    subtitle: 'Organise tes propres matchs, fixe les règles et invite d\'autres joueurs à rejoindre l\'aventure.',
    color: '#C4F26B',
  },
  {
    id: 3,
    icon: 'comments',
    title: 'Connecte-toi avec les joueurs',
    subtitle: 'Discute avec les autres participants, coordonne ton équipe et construis ton réseau de joueurs.',
    color: '#C4F26B',
  },
];

function Slide({ slide, index, scrollX, slideWidth, theme }) {
  const contentStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * slideWidth, index * slideWidth, (index + 1) * slideWidth];
    const opacity = interpolate(scrollX.value, inputRange, [0.3, 1, 0.3], Extrapolation.CLAMP);
    return { opacity };
  });

  const iconStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * slideWidth, index * slideWidth, (index + 1) * slideWidth];
    const scale = interpolate(scrollX.value, inputRange, [0.7, 1, 0.7], Extrapolation.CLAMP);
    return { transform: [{ scale }] };
  });

  return (
    <View style={{ width: slideWidth }} className="items-center justify-center px-2">
      <Animated.View style={contentStyle} className="items-center">
        <Animated.View
          style={[{ backgroundColor: theme.accent + '20' }, iconStyle]}
          className="w-24 h-24 rounded-full items-center justify-center mb-6"
        >
          <FontAwesome name={slide.icon} size={48} color={theme.accent} />
        </Animated.View>
        <Text className="text-2xl font-black text-center mb-3 uppercase tracking-tighter" style={{ color: theme.text }}>
          {slide.title}
        </Text>
        <Text className="text-sm text-center leading-5 font-medium" style={{ color: theme.textSecondary }}>
          {slide.subtitle}
        </Text>
      </Animated.View>
    </View>
  );
}

function Dot({ index, scrollX, slideWidth, theme }) {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * slideWidth, index * slideWidth, (index + 1) * slideWidth];
    const width = interpolate(scrollX.value, inputRange, [8, 24, 8], Extrapolation.CLAMP);
    const backgroundColor = interpolateColor(scrollX.value, inputRange, [theme.border, theme.accent, theme.border]);
    return { width, backgroundColor };
  });

  return <Animated.View className="mx-1 rounded-full" style={[{ height: 8 }, dotStyle]} />;
}

export default function Onboarding() {
  const router = useRouter();
  const theme = useTheme();
  const scrollRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { width: screenWidth } = useWindowDimensions();
  const cardOuterColor = theme.isDark ? '#0f1f14' : '#FFFFFF';
  const cardMiddleColor = '#237D2C';
  const cardInnerColor = theme.isDark ? '#172735' : '#FFFFFF';
  const slideWidth = screenWidth - 80;
  const scrollX = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
    runOnJS(setCurrentIndex)(Math.round(event.contentOffset.x / slideWidth));
  });

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      scrollRef.current?.scrollTo({ x: (currentIndex + 1) * slideWidth, animated: true });
      setCurrentIndex(currentIndex + 1);
    } else {
      router.replace('/(auth)/login');
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: '#237D2C' }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <LinearGradient colors={['#237D2C', '#1f7027', '#185921']} className="absolute inset-0" />

      <SafeAreaView className="flex-1 px-4" style={{ paddingBottom: 20 }}>
        <Animated.View entering={FadeIn.duration(450)} className="flex-1 rounded-[46px] p-2.5" style={{ backgroundColor: cardOuterColor }}>
          <View className="flex-1 rounded-[44px] p-2.5" style={{ backgroundColor: cardMiddleColor }}>
            <View className="flex-1 rounded-[42px] p-8 shadow-2xl" style={{ backgroundColor: cardInnerColor }}>

              {/* Slides */}
              <Animated.ScrollView
                ref={scrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                className="flex-1"
              >
                {slides.map((slide, index) => (
                  <Slide
                    key={slide.id}
                    slide={slide}
                    index={index}
                    scrollX={scrollX}
                    slideWidth={slideWidth}
                    theme={theme}
                  />
                ))}
              </Animated.ScrollView>

              {/* Dots indicator */}
              <View className="flex-row justify-center py-4" accessible={false} importantForAccessibility="no-hide-descendants">
                {slides.map((_, index) => (
                  <Dot key={index} index={index} scrollX={scrollX} slideWidth={slideWidth} theme={theme} />
                ))}
              </View>

              {/* Buttons */}
              <View className="gap-3">
                <AnimatedPressable
                  className="rounded-2xl py-4 items-center shadow-xl"
                  style={{ backgroundColor: theme.accent }}
                  onPress={handleNext}
                  scaleTo={0.97}
                  accessibilityRole="button"
                  accessibilityLabel={currentIndex < slides.length - 1 ? 'Suivant' : 'Commencer'}
                >
                  <Text className="font-black text-lg uppercase" style={{ color: theme.accentContrast }}>
                    {currentIndex < slides.length - 1 ? 'Suivant' : 'Commencer'}
                  </Text>
                </AnimatedPressable>

                <AnimatedPressable
                  className="py-3 items-center"
                  onPress={() => router.replace('/(auth)/login')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  scaleTo={0.94}
                  haptic={false}
                  accessibilityRole="button"
                  accessibilityLabel="Se connecter"
                >
                  <Text className="text-xs font-bold" style={{ color: theme.textSecondary }}>
                    {"J'ai déjà un compte "}
                    <Text className="font-black uppercase" style={{ color: theme.accent }}>Se connecter</Text>
                  </Text>
                </AnimatedPressable>
              </View>

            </View>
          </View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}
