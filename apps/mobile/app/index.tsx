import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useMobileStore } from '../src/store/mobile-store';

export default function SplashScreen() {
  const router = useRouter();
  const hasOnboarded = useMobileStore((s) => s.hasOnboarded);

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace(hasOnboarded ? '/(tabs)/home' : '/onboarding');
    }, 600);
    return () => clearTimeout(timer);
  }, [hasOnboarded, router]);

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>RideWise</Text>
      <Text style={styles.tagline}>Compare. Choose. Save.</Text>
      <Text style={styles.market}>Delhi NCR · India</Text>
      <ActivityIndicator size="large" color="#10B981" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#4C1D95',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  brand: { fontSize: 36, fontWeight: '800', color: '#FFFFFF' },
  tagline: { marginTop: 8, fontSize: 16, fontWeight: '600', color: '#E9D5FF' },
  market: { marginTop: 4, fontSize: 13, color: '#C4B5FD' },
  loader: { marginTop: 28 },
});
