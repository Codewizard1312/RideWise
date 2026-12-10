import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { FareQuote } from '@ridewise/shared-types';
import { ProviderBadge } from '../../src/components/ProviderBadge';
import { mobileApi } from '../../src/lib/api';
import { useMobileStore } from '../../src/store/mobile-store';

export default function MobileComparisonScreen() {
  const { searchId } = useLocalSearchParams<{ searchId: string }>();
  const router = useRouter();
  const { lastComparison, setSelectedQuote, setLastRedirect } = useMobileStore();
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ['mobile-comparison', searchId],
    queryFn: () => mobileApi.getRideComparison(searchId),
    initialData:
      lastComparison?.searchId === searchId ? lastComparison : undefined,
  });

  const handleBook = async (quote: FareQuote) => {
    if (!query.data) return;
    setBusy(true);
    try {
      const redirect = await mobileApi.createBookingRedirect({
        searchId: query.data.searchId,
        quoteId: quote.quoteId,
        provider: quote.provider,
        category: quote.category,
        pickup: query.data.pickup,
        destination: query.data.destination,
        platform: 'android',
      });
      setLastRedirect(redirect);
      router.push('/booking-redirect');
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
            return (
              <View
                key={quote.quoteId}
                style={[styles.card, isCheapest ? styles.cheapestCard : null]}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ProviderBadge provider={quote.provider} />
                    <Text style={styles.rideType}>{quote.providerRideType}</Text>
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
                    onPress={() => handleBook(quote)}
                  >
                    <Text style={styles.bookText}>Book Now</Text>
                  </Pressable>
                  <Pressable
                    style={styles.detailBtn}
                    onPress={() => {
                      setSelectedQuote(quote);
                      router.push('/ride-details');
                    }}
                  >
                    <Text style={styles.detailText}>Details</Text>
                  </Pressable>
                </View>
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
  badges: { flexDirection: 'row', gap: 6 },
  cheapBadge: { backgroundColor: '#10B981', color: '#FFFFFF', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  demoBadge: { backgroundColor: '#FDE68A', color: '#78350F', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  price: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  bookBtn: { flex: 1, backgroundColor: '#4C1D95', paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  bookText: { color: '#FFFFFF', fontWeight: '700' },
  detailBtn: { borderWidth: 1, borderColor: '#CBD5E1', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12 },
  detailText: { color: '#334155', fontWeight: '600' },
});
