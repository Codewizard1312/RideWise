import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { BookingMode, FareQuote } from '@ridewise/shared-types';
import { ProviderBadge } from '../../src/components/ProviderBadge';
import { mobileApi } from '../../src/lib/api';
import { useMobileStore } from '../../src/store/mobile-store';

export default function MobileComparisonScreen() {
  const { searchId } = useLocalSearchParams<{ searchId: string }>();
  const router = useRouter();
  const {
    lastComparison,
    providerCapabilities,
    setLastComparison,
    setActiveJourneySelection,
    setLastRedirect,
    setProviderCapabilities,
  } = useMobileStore();
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ['mobile-comparison', searchId],
    queryFn: () => mobileApi.getRideComparison(searchId),
    initialData:
      lastComparison?.searchId === searchId ? lastComparison : undefined,
  });

  const capQuery = useQuery({
    queryKey: ['mobile-provider-capabilities'],
    queryFn: () => mobileApi.getProviderCapabilities(),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (query.data) {
      setLastComparison(query.data);
    }
  }, [query.data, setLastComparison]);

  useEffect(() => {
    if (capQuery.data?.providers) {
      setProviderCapabilities(capQuery.data.providers);
    }
  }, [capQuery.data, setProviderCapabilities]);

  const handleBook = async (
    quote: FareQuote,
    bookingMode: BookingMode = 'selected_vehicle',
  ) => {
    if (!query.data) return;
    setBusy(true);
    setActiveJourneySelection(quote);
    try {
      const redirect = await mobileApi.createBookingRedirect({
        journeyId: query.data.searchId,
        searchId: query.data.searchId,
        quoteId: quote.quoteId,
        provider: quote.provider,
        bookingMode,
        vehicleCategory: quote.category,
        category: quote.category,
        productId: quote.providerProductId ?? undefined,
        pickup: query.data.pickup,
        destination: query.data.destination,
        distanceKm: query.data.route.distanceKm,
        durationMinutes: query.data.route.durationMinutes,
        platform: 'android',
      });
      setLastRedirect(redirect);
      router.push('/booking-redirect');
    } catch (err) {
      Alert.alert(
        'Redirect Error',
        err instanceof Error
          ? err.message
          : 'Unable to prepare provider booking redirect.',
      );
    } finally {
      setBusy(false);
    }
  };

  if (query.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4C1D95" />
      </View>
    );
  }

  if (!query.data) {
    return (
      <View style={styles.center}>
        <Text>Unable to load fare comparison.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {query.data.containsDemoQuotes ? (
        <View style={styles.demoBanner}>
          <Text style={styles.demoText}>DEMO PRICES: {query.data.disclaimer}</Text>
        </View>
      ) : null}

      {query.data.groups.map((group) => (
        <View key={group.category} style={styles.group}>
          <Text style={styles.catTitle}>{group.category.toUpperCase()}</Text>
          {group.savings ? (
            <Text style={styles.savings}>
              Save ₹{Math.round(group.savings.savingsAmount)} ({group.savings.savingsPercentage}%) with{' '}
              {group.savings.cheapestProvider.toUpperCase()}
            </Text>
          ) : null}

          {group.quotes.map((quote) => {
            const isCheapest = quote.quoteId === group.cheapestQuoteId;
            const cap = providerCapabilities[quote.provider];
            const supportsFullTransfer =
              cap?.integrationStatus === 'FULL_JOURNEY_TRANSFER' ||
              quote.supportsRouteDeepLink;

            return (
              <View
                key={quote.quoteId}
                style={[styles.card, isCheapest ? styles.cheapestCard : null]}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ProviderBadge provider={quote.provider} />
                    <View>
                      <Text style={styles.rideType}>{quote.providerRideType}</Text>
                      <Text style={styles.transferTag}>
                        {supportsFullTransfer
                          ? 'Auto pickup & drop transfer'
                          : 'Opens provider app (manual route)'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.badges}>
                    {isCheapest ? <Text style={styles.cheapBadge}>CHEAPEST</Text> : null}
                    {quote.isDemo ? <Text style={styles.demoBadge}>DEMO</Text> : null}
                  </View>
                </View>

                <Text style={styles.price}>
                  {quote.quoteSource === 'LINK_ONLY'
                    ? 'Check live fare in app'
                    : `₹${Math.round(quote.estimatedFareMin)} – ₹${Math.round(quote.estimatedFareMax)}`}
                </Text>

                <View style={styles.actions}>
                  <Pressable
                    style={styles.bookBtn}
                    disabled={busy}
                    onPress={() => handleBook(quote, 'selected_vehicle')}
                  >
                    <Text style={styles.bookText}>
                      {supportsFullTransfer
                        ? 'Book Selected Ride'
                        : `Open ${quote.providerDisplayName}`}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.detailBtn}
                    onPress={() => {
                      setActiveJourneySelection(quote);
                      router.push('/ride-details');
                    }}
                  >
                    <Text style={styles.detailText}>Details</Text>
                  </Pressable>
                </View>

                {supportsFullTransfer ? (
                  <Pressable
                    style={styles.viewAllBtn}
                    disabled={busy}
                    onPress={() => handleBook(quote, 'view_all')}
                  >
                    <Text style={styles.viewAllText}>
                      View All Rides in {quote.providerDisplayName}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  demoBanner: { backgroundColor: '#FEF3C7', padding: 12, borderRadius: 12 },
  demoText: { color: '#78350F', fontSize: 12, fontWeight: '700' },
  group: { gap: 10 },
  catTitle: { fontSize: 14, fontWeight: '800', color: '#4C1D95' },
  savings: { fontSize: 13, fontWeight: '700', color: '#10B981' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  cheapestCard: { borderColor: '#10B981', backgroundColor: '#ECFDF5' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rideType: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  transferTag: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  badges: { flexDirection: 'row', gap: 6 },
  cheapBadge: { backgroundColor: '#10B981', color: '#FFFFFF', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  demoBadge: { backgroundColor: '#FDE68A', color: '#78350F', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  price: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  bookBtn: { flex: 1, backgroundColor: '#4C1D95', paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  bookText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  detailBtn: { borderWidth: 1, borderColor: '#CBD5E1', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12 },
  detailText: { color: '#334155', fontWeight: '600' },
  viewAllBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  viewAllText: { color: '#4C1D95', fontWeight: '700', fontSize: 12 },
});
