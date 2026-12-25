import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BookingMode } from '@ridewise/shared-types';
import { ProviderBadge } from '../src/components/ProviderBadge';
import { mobileApi } from '../src/lib/api';
import { useMobileStore } from '../src/store/mobile-store';

export default function MobileRideDetailsScreen() {
  const router = useRouter();
  const {
    selectedQuote,
    lastComparison,
    providerCapabilities,
    setLastRedirect,
  } = useMobileStore();
  const [busy, setBusy] = useState(false);

  if (!selectedQuote || !lastComparison) {
    return (
      <View style={styles.container}>
        <Text>No ride selected.</Text>
      </View>
    );
  }

  const cap = providerCapabilities[selectedQuote.provider];
  const supportsFullTransfer =
    cap?.integrationStatus === 'FULL_JOURNEY_TRANSFER' ||
    selectedQuote.supportsRouteDeepLink;

  const handleBook = async (bookingMode: BookingMode = 'selected_vehicle') => {
    setBusy(true);
    try {
      const redirect = await mobileApi.createBookingRedirect({
        journeyId: lastComparison.searchId,
        searchId: lastComparison.searchId,
        quoteId: selectedQuote.quoteId,
        provider: selectedQuote.provider,
        bookingMode,
        vehicleCategory: selectedQuote.category,
        category: selectedQuote.category,
        productId: selectedQuote.providerProductId ?? undefined,
        pickup: lastComparison.pickup,
        destination: lastComparison.destination,
        distanceKm: lastComparison.route.distanceKm,
        durationMinutes: lastComparison.route.durationMinutes,
        platform: 'android',
      });
      setLastRedirect(redirect);
      router.push('/booking-redirect');
    } catch (err) {
      Alert.alert(
        'Redirect Error',
        err instanceof Error
          ? err.message
          : 'Unable to prepare provider booking link.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <ProviderBadge provider={selectedQuote.provider} />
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
        <Text style={styles.transferNote}>
          {supportsFullTransfer
            ? 'Pickup and destination coordinates & addresses will be prefilled in the official provider app.'
            : 'Partner approval is required for automated route prefill. Copy Journey Details on the next screen.'}
        </Text>
      </View>

      <Pressable
        style={styles.btn}
        disabled={busy}
        onPress={() => handleBook('selected_vehicle')}
      >
        <Text style={styles.btnText}>
          {supportsFullTransfer
            ? `Book Selected Ride in ${selectedQuote.providerDisplayName}`
            : `Open ${selectedQuote.providerDisplayName}`}
        </Text>
      </Pressable>

      {supportsFullTransfer ? (
        <Pressable
          style={styles.secondaryBtn}
          disabled={busy}
          onPress={() => handleBook('view_all')}
        >
          <Text style={styles.secondaryText}>
            View All Rides in {selectedQuote.providerDisplayName}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, gap: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  meta: { fontSize: 13, color: '#64748B' },
  transferNote: { fontSize: 12, fontWeight: '600', color: '#4C1D95', marginTop: 4 },
  price: { fontSize: 26, fontWeight: '800', color: '#10B981', marginVertical: 4 },
  btn: { backgroundColor: '#10B981', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  secondaryBtn: { borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  secondaryText: { color: '#0F172A', fontSize: 14, fontWeight: '700' },
});
