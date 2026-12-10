import { useEffect } from 'react';
import { BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMobileStore } from '../src/store/mobile-store';

export default function MobileBookingRedirectScreen() {
  const router = useRouter();
  const redirect = useMobileStore((s) => s.lastRedirect);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.back();
      return true;
    });
    return () => sub.remove();
  }, [router]);

  if (!redirect) {
    return (
      <View style={styles.container}>
        <Text>No active booking redirect.</Text>
      </View>
    );
  }

  const openApp = async () => {
    const url = redirect.links.appDeepLink || redirect.links.webBookingUrl;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else if (redirect.links.playStoreUrl) {
      await Linking.openURL(redirect.links.playStoreUrl);
    } else {
      await Linking.openURL(redirect.links.webBookingUrl);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Open {redirect.providerDisplayName}</Text>
        <Text style={styles.body}>{redirect.disclaimer}</Text>
        <Text style={styles.note}>
          {redirect.passesPickupAndDestination
            ? 'Pickup & destination passed automatically.'
            : 'Confirm pickup & destination inside the provider app.'}
        </Text>
      </View>

      <Pressable style={styles.primaryBtn} onPress={openApp}>
        <Text style={styles.primaryText}>Launch {redirect.providerDisplayName} App</Text>
      </Pressable>

      <Pressable
        style={styles.secondaryBtn}
        onPress={() => Linking.openURL(redirect.links.webBookingUrl)}
      >
        <Text style={styles.secondaryText}>Open Official Website Fallback</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, gap: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  body: { fontSize: 14, color: '#334155', lineHeight: 20 },
  note: { fontSize: 12, fontWeight: '700', color: '#4C1D95' },
  primaryBtn: { backgroundColor: '#4C1D95', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 14, paddingVertical: 14, alignItems: 'center', backgroundColor: '#FFFFFF' },
  secondaryText: { color: '#0F172A', fontSize: 14, fontWeight: '600' },
});
