import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RIDE_CATEGORIES } from '@ridewise/shared-types';
import { mobileApi } from '../../src/lib/api';
import { useMobileStore } from '../../src/store/mobile-store';

export default function MobileHomeScreen() {
  const router = useRouter();
  const {
    pickup,
    destination,
    selectedCategories,
    includeDemoQuotes,
    swapLocations,
    toggleCategory,
    setLastComparison,
  } = useMobileStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async () => {
    setError(null);
    setLoading(true);
    try {
      const comparison = await mobileApi.compareRides({
        pickup,
        destination,
        categories: selectedCategories,
        includeDemoQuotes,
      });
      setLastComparison(comparison);
      router.push(`/compare/${encodeURIComponent(comparison.searchId)}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error. Check backend connectivity and try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>RideWise · Delhi NCR</Text>
      <Text style={styles.sub}>Compare. Choose. Save.</Text>

      <View style={styles.card}>
        <Pressable
          style={styles.locationRow}
          onPress={() => router.push('/location-picker?target=pickup')}
        >
          <Text style={styles.label}>PICKUP</Text>
          <Text style={styles.value}>{pickup.label}</Text>
          <Text style={styles.addr} numberOfLines={1}>
            {pickup.address}
          </Text>
        </Pressable>

        <Pressable style={styles.swapBtn} onPress={swapLocations}>
          <Text style={styles.swapText}>↕ Swap Pickup & Drop</Text>
        </Pressable>

        <Pressable
          style={styles.locationRow}
          onPress={() => router.push('/location-picker?target=destination')}
        >
          <Text style={styles.label}>DESTINATION</Text>
          <Text style={styles.value}>{destination.label}</Text>
          <Text style={styles.addr} numberOfLines={1}>
            {destination.address}
          </Text>
        </Pressable>

        <Pressable
          style={styles.mapLink}
          onPress={() => router.push('/map')}
        >
          <Text style={styles.mapLinkText}>View Route on Map →</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Ride Categories</Text>
      <View style={styles.chips}>
        {RIDE_CATEGORIES.map((cat) => {
          const active = selectedCategories.includes(cat);
          return (
            <Pressable
              key={cat}
              onPress={() => toggleCategory(cat)}
              style={[styles.chip, active ? styles.chipActive : null]}
            >
              <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                {cat.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={styles.cta}
        onPress={handleCompare}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.ctaText}>Compare Fares</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 20, gap: 16 },
  heading: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  sub: { fontSize: 13, color: '#64748B', marginTop: -10 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  locationRow: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
  },
  label: { fontSize: 10, fontWeight: '700', color: '#64748B' },
  value: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  addr: { fontSize: 12, color: '#64748B', marginTop: 2 },
  swapBtn: { alignSelf: 'flex-end', paddingVertical: 4, paddingHorizontal: 8 },
  swapText: { fontSize: 12, fontWeight: '700', color: '#4C1D95' },
  mapLink: { alignItems: 'center', paddingTop: 4 },
  mapLinkText: { color: '#4C1D95', fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#475569' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chipActive: { backgroundColor: '#4C1D95', borderColor: '#4C1D95' },
  chipText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  chipTextActive: { color: '#FFFFFF' },
  error: { color: '#DC2626', fontSize: 13, fontWeight: '600' },
  cta: {
    backgroundColor: '#4C1D95',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 6,
  },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
