import { StyleSheet, Text, View } from 'react-native';
import type { ProviderId } from '@ridewise/shared-types';

export function ProviderBadge({ provider }: { provider: ProviderId }) {
  if (provider === 'uber') {
    return (
      <View style={[styles.tile, styles.uberTile]}>
        <Text style={styles.uberText}>Uber</Text>
      </View>
    );
  }
  if (provider === 'ola') {
    return (
      <View style={[styles.tile, styles.olaTile]}>
        <View style={styles.olaOuter}>
          <View style={styles.olaInner} />
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.tile, styles.rapidoTile]}>
      <Text style={styles.rapidoText}>R</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uberTile: { backgroundColor: '#0A0A0A' },
  uberText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  olaTile: { backgroundColor: '#0F172A' },
  olaOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
  },
  olaInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0F172A',
  },
  rapidoTile: { backgroundColor: '#FACC15' },
  rapidoText: { color: '#111827', fontSize: 16, fontWeight: '900' },
});
