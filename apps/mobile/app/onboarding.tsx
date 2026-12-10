import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMobileStore } from '../src/store/mobile-store';

export default function OnboardingScreen() {
  const router = useRouter();
  const setOnboarded = useMobileStore((s) => s.setOnboarded);

  const finish = (target: '/(tabs)/home' | '/login') => {
    setOnboarded(true);
    router.replace(target);
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.badge}>DELHI NCR LAUNCH</Text>
        <Text style={styles.title}>Compare Uber, Ola & Rapido in one place</Text>
        <Text style={styles.body}>
          Enter your pickup and destination once. RideWise compares Bike, Auto,
          Mini, Sedan, and SUV fares, highlights the lowest ride, and opens the
          official booking app.
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.primaryBtn} onPress={() => finish('/(tabs)/home')}>
          <Text style={styles.primaryText}>Start Comparing Rides</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => finish('/login')}>
          <Text style={styles.secondaryText}>Sign In / Register</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
    padding: 24,
    paddingTop: 72,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 24,
  },
  badge: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    marginTop: 12,
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 34,
  },
  body: {
    marginTop: 14,
    fontSize: 15,
    color: '#CBD5E1',
    lineHeight: 22,
  },
  actions: { gap: 12 },
  primaryBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#475569',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
  },
  secondaryText: { color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
});
