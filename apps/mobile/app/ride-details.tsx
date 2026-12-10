import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '../src/lib/api';
import { useMobileStore } from '../src/store/mobile-store';

export default function MobileRideDetailsScreen() {
  const router = useRouter();
  const { selectedQuote, lastComparison, setLastRedirect } = useMobileStore();

  if (!selectedQuote || !lastComparison) {
    return (
      <View style={styles.container}>
        <Text>No ride selected.</Text>
      </View>
    );
  }

  const handleBook = async () => {
    const redirect = await mobileApi.createBookingRedirect({
      searchId: lastComparison.searchId,
      quoteId: selectedQuote.quoteId,
      provider: selectedQuote.provider,
      category: selectedQuote.category,
      pickup: lastComparison.pickup,
      destination: lastComparison.destination,
      platform: 'android',
    });
    setLastRedirect(redirect);
    router.push('/booking-redirect');
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{selectedQuote.providerRideType}</Text>
        <Text style={styles.meta}>
          Provider: {selectedQuote.providerDisplayName} · Source: {selectedQuote.quoteSource}
        </Text>
        <Text style={styles.price}>
          {selectedQuote.quoteSource === 'LINK_ONLY'
            ? 'Check fare in app'
            : `₹${Math.round(selectedQuote.estimatedFareMin)} – ₹${Math.round(selectedQuote.estimatedFareMax)}`}
        </Text>
        <Text style={styles.meta}>
          ETA: {selectedQuote.etaMinutes !== null ? `${selectedQuote.etaMinutes} min` : 'In app'} · Trip ~{lastComparison.route.durationMinutes} min
        </Text>
      </View>

      <Pressable style={styles.btn} onPress={handleBook}>
        <Text style={styles.btnText}>Continue to {selectedQuote.providerDisplayName}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20, gap: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, gap: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  meta: { fontSize: 13, color: '#64748B' },
  price: { fontSize: 26, fontWeight: '800', color: '#10B981', marginVertical: 4 },
  btn: { backgroundColor: '#10B981', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
