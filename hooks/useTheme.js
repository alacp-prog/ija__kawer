import { useColorScheme } from 'react-native';

export const useTheme = () => {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const theme = {
        isDark,
        // Pro Base Palette
        background: isDark ? '#0F0F12' : '#F3F4F6', // Gris clair pour mode light
        surface: isDark ? '#16161A' : '#FFFFFF',
        surfaceSecondary: isDark ? '#1E1E24' : '#E5E7EB',
        surfaceDeep: isDark ? '#0B0B0E' : '#D1D5DB',

        // Typography
        text: isDark ? '#F9FAFB' : '#111827',
        textSecondary: isDark ? '#9CA3AF' : '#4B5563',

        // Brand Accents
        accent: isDark ? '#C4F26B' : '#0F172A',
        accentDeep: isDark ? '#A3E635' : '#020617',
        accentContrast: isDark ? '#0F172A' : '#F8FAFC',
        accentMuted: isDark ? 'rgba(196, 242, 107, 0.12)' : 'rgba(15, 23, 42, 0.08)',

        // Navigation Options
        activeTab: isDark ? '#C4F26B' : '#2563EB', // Bleu vibrant pour light mode, vert pour dark

        // Infrastructure
        border: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
        inputBackground: isDark ? '#0F0F12' : '#FFFFFF',
        cardShadow: isDark ? 'rgba(0, 0, 0, 0.8)' : 'rgba(0, 0, 0, 0.08)',
        placeholder: isDark ? '#353438' : '#cbd5e1',

        // Semantic
        success: '#22C55E',
        error: '#EF4444',
        red: '#EF4444',
        warning: '#F59E0B',
        info: '#3B82F6',
    };

    return theme;
};
