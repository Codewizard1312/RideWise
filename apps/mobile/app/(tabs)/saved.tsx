import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '../../src/lib/api';
import { useMobileStore } from '../../src/store/mobile-store';

export default function MobileSavedPlacesScreen() {
  const router = useRouter();
  const { user, setPickup, setDestination } = useMobileStore();
  const query = useQuery({
    queryKey: ['mobile-favourites'],
    queryFn: () => mobileApi.getFavouriteLocations(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <View style={styles.empty}>
        <Text style={styles.title}>Sign in to view saved Home & Work places</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/login')}>
          <Text style={styles.btnText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={query.data?.items ?? []}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No saved places yet.</Text>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.label}>{item.label}</Text>
          <Text style={styles.addr}>{item.location.address}</Text>
          <View style={styles.row}>
            <Pressable
              style={styles.actionBtn}
              onPress={() => {
                setPickup(item.location);
                router.push('/(tabs)/home');
              }}
            >
              <Text style={styles.actionText}>Set Pickup</Text>
            </Pressable>
            <Pressable
              style={styles.actionBtn}
              onPress={() => {
                setDestination(item.location);
                router.push('/(tabs)/home');
              }}
            >
              <Text style={styles.actionText}>Set Drop</Text>
            </Pressable>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 16, fontWeight: '700', color: '#0F172A', textAlign: 'center' },
  emptyText: { textAlign: 'center', color: '#64748B', marginTop: 40 },
  btn: { backgroundColor: '#4C1D95', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
  card: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  label: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  addr: { marginTop: 4, fontSize: 12, color: '#64748B' },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: { backgroundColor: '#EDE9FE', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  actionText: { color: '#4C1D95', fontWeight: '700', fontSize: 12 },
});
