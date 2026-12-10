import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMobileStore } from '../../src/store/mobile-store';

export default function MobileProfileScreen() {
  const router = useRouter();
  const { user, logout } = useMobileStore();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.fullName || 'Guest Commuter'}</Text>
        <Text style={styles.email}>{user?.email || 'Not signed in'}</Text>
        <Text style={styles.city}>City: {user?.defaultCity || 'Delhi NCR'}</Text>
      </View>

      <Pressable style={styles.rowBtn} onPress={() => router.push('/settings')}>
        <Text style={styles.rowText}>App Settings & Preferences</Text>
      </Pressable>

      {user ? (
        <Pressable
          style={[styles.rowBtn, styles.logoutBtn]}
          onPress={() => {
            logout();
            router.replace('/login');
          }}
        >
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      ) : (
        <Pressable style={styles.primaryBtn} onPress={() => router.push('/login')}>
          <Text style={styles.primaryText}>Sign In / Register</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  name: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  email: { marginTop: 4, fontSize: 13, color: '#64748B' },
  city: { marginTop: 6, fontSize: 13, fontWeight: '600', color: '#4C1D95' },
  rowBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rowText: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  logoutBtn: { borderColor: '#FECDD3', backgroundColor: '#FFF1F2' },
  logoutText: { fontSize: 15, fontWeight: '700', color: '#E11D48' },
  primaryBtn: { backgroundColor: '#4C1D95', borderRadius: 14, padding: 16, alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
