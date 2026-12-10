import { StyleSheet, Text, View } from 'react-native';
import { useMobileStore } from '../src/store/mobile-store';

export default function MapScreen() {
  const { pickup, destination, lastComparison } = useMobileStore();

  return (
    <View style={styles.container}>
      <View style={styles.mapCard}>
        <Text style={styles.badge}>DELHI NCR ROUTE PREVIEW</Text>
        <Text style={styles.point}>
          Pickup: {pickup.label} ({pickup.coordinates.latitude.toFixed(4)},{' '}
          {pickup.coordinates.longitude.toFixed(4)})
        </Text>
        <Text style={styles.point}>
          Destination: {destination.label} (
          {destination.coordinates.latitude.toFixed(4)},{' '}
          {destination.coordinates.longitude.toFixed(4)})
        </Text>
        {lastComparison ? (
          <Text style={styles.routeMeta}>
            Distance: {lastComparison.route.distanceKm} km · Est. Duration:{' '}
            {lastComparison.route.durationMinutes} min
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20 },
  mapCard: {
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  badge: { color: '#10B981', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  point: { color: '#F8FAFC', fontSize: 14, fontWeight: '600' },
  routeMeta: { color: '#C4B5FD', fontSize: 13, marginTop: 6, fontWeight: '700' },
});
