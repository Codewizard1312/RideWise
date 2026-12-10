import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { AutocompleteSuggestion } from '@ridewise/shared-types';
import { mobileApi } from '../src/lib/api';
import { useMobileStore } from '../src/store/mobile-store';

export default function LocationPickerScreen() {
  const { target } = useLocalSearchParams<{ target?: 'pickup' | 'destination' }>();
  const router = useRouter();
  const { setPickup, setDestination } = useMobileStore();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AutocompleteSuggestion[]>([]);
  const [permissionMessage, setPermissionMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    mobileApi
      .autocompleteLocations(query)
      .then((res) => {
        if (active) setResults(res.suggestions);
      })
      .catch(() => {
        if (active) setResults([]);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const applyLocation = (point: {
    label: string;
    address: string;
    coordinates: { latitude: number; longitude: number };
    placeId?: string;
    city?: string;
  }) => {
    if (target === 'destination') {
      setDestination(point);
    } else {
      setPickup(point);
    }
    router.back();
  };

  const handleUseGps = async () => {
    setPermissionMessage(null);
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setPermissionMessage(
        'Location permission denied. Search Delhi NCR locations manually below.',
      );
      return;
    }
    const pos = await Location.getCurrentPositionAsync({});
    try {
      const resolved = await mobileApi.reverseGeocode(
        pos.coords.latitude,
        pos.coords.longitude,
      );
      applyLocation(resolved);
    } catch {
      applyLocation({
        label: 'Current GPS Location',
        address: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
        coordinates: {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        },
        city: 'Delhi NCR',
      });
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search Delhi NCR landmark, metro, airport..."
        style={styles.input}
      />

      {target !== 'destination' && (
        <Pressable style={styles.gpsBtn} onPress={handleUseGps}>
          <Text style={styles.gpsText}>Use Current GPS Location</Text>
        </Pressable>
      )}

      {permissionMessage ? (
        <Text style={styles.warn}>{permissionMessage}</Text>
      ) : null}

      <FlatList
        data={results}
        keyExtractor={(item) => item.placeId}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() =>
              applyLocation({
                label: item.label,
                address: item.address,
                coordinates: item.coordinates,
                placeId: item.placeId,
                city: item.city,
              })
            }
          >
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.addr}>{item.address}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16, gap: 12 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  gpsBtn: {
    backgroundColor: '#EDE9FE',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  gpsText: { color: '#4C1D95', fontWeight: '700', fontSize: 14 },
  warn: { color: '#B45309', fontSize: 12, fontWeight: '600' },
  row: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  label: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  addr: { marginTop: 2, fontSize: 12, color: '#64748B' },
});
