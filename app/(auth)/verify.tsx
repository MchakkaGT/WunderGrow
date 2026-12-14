import { useRouter } from 'expo-router';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';

export default function VerifyScreen() {
    const { user, reloadUser, signOut, resendVerification } = useAuth();
    const router = useRouter();
    const { t } = useTranslation();
    const isDark = useColorScheme() === 'dark';

    const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
    const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

    const handleCheckVerification = async () => {
        try {
            const updatedUser = await reloadUser();
            if (updatedUser?.emailVerified) {
                Alert.alert(t('verify_success_title'), t('verify_success_msg'));
                router.replace('/(tabs)');
            } else {
                Alert.alert(t('verify_not_verified_title'), t('verify_not_verified_msg'));
            }
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    const handleResend = async () => {
        try {
            await resendVerification();
            Alert.alert(t('verify_resent_title'), t('verify_resent_msg'));
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    const handleLogout = async () => {
        try {
            await signOut();
            router.replace('/(auth)/login');
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}>
            <View style={styles.inner}>
                <ThemedText style={styles.emoji}>📧</ThemedText>
                <ThemedText type="title" style={[styles.title, { color: heading }]}>{t('verify_title')}</ThemedText>
                <ThemedText style={[styles.description, { color: heading }]}>
                    {t('verify_sent_to')}
                    {"\n"}
                    <ThemedText style={styles.email}>{user?.email}</ThemedText>
                </ThemedText>
                <ThemedText style={styles.instruction}>{t('verify_instruction')}</ThemedText>

                <TouchableOpacity style={styles.button} onPress={handleCheckVerification}>
                    <ThemedText style={styles.buttonText}>{t('verify_check_btn')}</ThemedText>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.secondaryButton, isDark && { borderColor: WunderGrowColors.primary }]} onPress={handleResend}>
                    <ThemedText style={styles.secondaryButtonText}>{t('verify_resend')}</ThemedText>
                </TouchableOpacity>

                <TouchableOpacity style={styles.link} onPress={handleLogout}>
                    <ThemedText style={styles.linkText}>{t('verify_logout')}</ThemedText>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: WunderGrowColors.pastelBg,
    },
    inner: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 32,
        alignItems: 'center',
    },
    emoji: {
        fontSize: 48,
        marginBottom: 16,
    },
    title: {
        textAlign: 'center',
        color: WunderGrowColors.primaryDark,
        marginBottom: 16,
    },
    description: {
        textAlign: 'center',
        fontSize: 16,
        marginBottom: 8,
        color: WunderGrowColors.primaryDark,
    },
    email: {
        fontFamily: 'Nunito_700Bold',
        color: WunderGrowColors.primary,
    },
    instruction: {
        textAlign: 'center',
        fontSize: 14,
        color: WunderGrowColors.primary,
        marginBottom: 40,
        fontFamily: 'Nunito_600SemiBold',
    },
    button: {
        backgroundColor: WunderGrowColors.primary,
        height: 54,
        width: '100%',
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: WunderGrowColors.primary,
        shadowOpacity: 0.2,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3,
    },
    buttonText: {
        color: WunderGrowColors.white,
        fontSize: 18,
        fontFamily: 'Nunito_700Bold',
    },
    secondaryButton: {
        borderWidth: 1.5,
        borderColor: WunderGrowColors.primary,
        height: 54,
        width: '100%',
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    secondaryButtonText: {
        color: WunderGrowColors.primary,
        fontSize: 16,
        fontFamily: 'Nunito_700Bold',
    },
    link: {
        padding: 8,
    },
    linkText: {
        color: WunderGrowColors.primary,
        fontSize: 14,
        fontFamily: 'Nunito_600SemiBold',
    },
});
