import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '../../src/lib/api';
import { useMobileStore } from '../../src/store/mobile-store';

export default function MobileHistoryScreen() {
  const router = useRouter();
  const user = useMobileStore((s) => s.user);
  const query = useQuery({
    queryKey: ['mobile-history'],
    queryFn: () => mobileApi.getRideHistory(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <View style={styles.empty}>
        <Text style={styles.title}>Sign in to view synced ride history</Text>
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
      keyExtractor={(item) => item.searchId}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No searches recorded yet.</Text>
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.card}
          onPress={() => router.push(`/compare/${encodeURIComponent(item.searchId)}`)}
        >
          <Text style={styles.route}>
            {item.pickup.label} → {item.destination.label}
          </Text>
          <Text style={styles.meta}>
            {item.categories.join(' · ').toUpperCase()}
          </Text>
        </Pressable>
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
  route: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  meta: { marginTop: 4, fontSize: 12, color: '#64748B' },
});
