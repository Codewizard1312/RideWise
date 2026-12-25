import { useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ProviderBadge } from '../src/components/ProviderBadge';
import { useMobileStore } from '../src/store/mobile-store';

export default function MobileBookingRedirectScreen() {
  const router = useRouter();
  const { redirect, activeJourney, markAppResumed } = useMobileStore((s) => ({
    redirect: s.lastRedirect,
    activeJourney: s.activeJourney,
    markAppResumed: s.markAppResumed,
  }));
  const [resumedBanner, setResumedBanner] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.back();
      return true;
    });
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const now = new Date().toISOString();
        markAppResumed(now);
        setResumedBanner(true);
      }
    });
    return () => {
      sub.remove();
      appStateSub.remove();
    };
  }, [router, markAppResumed]);

  if (!redirect) {
    return (
      <View style={styles.container}>
        <Text>No active booking redirect.</Text>
      </View>
    );
  }

  const launchNativeApp = async () => {
    const primaryUrl = redirect.links.appDeepLink || redirect.bookingUrl;
    const webUrl = redirect.links.webBookingUrl || redirect.fallbackUrl;

    try {
      const supported = await Linking.canOpenURL(primaryUrl);
      if (supported) {
        await Linking.openURL(primaryUrl);
        return;
      }
      if (redirect.links.playStoreUrl) {
        const storeSupported = await Linking.canOpenURL(redirect.links.playStoreUrl);
        if (storeSupported) {
          await Linking.openURL(redirect.links.playStoreUrl);
          return;
        }
      }
      await Linking.openURL(webUrl);
    } catch {
      try {
        await Linking.openURL(webUrl);
      } catch {
        Alert.alert(
          'Unable to Open Provider',
          `Could not launch ${redirect.providerDisplayName}. Check your internet connection or use the official website button.`,
        );
      }
    }
  };

  const shareOrCopyJourneyDetails = async () => {
    if (!activeJourney) return;
    const summary = [
      `RideWise Journey for ${redirect.providerDisplayName}`,
      `Pickup: ${activeJourney.pickupName} (${activeJourney.pickupFullAddress})`,
      `Destination: ${activeJourney.destinationName} (${activeJourney.destinationFullAddress})`,
      `Estimate: ${activeJourney.distanceKm.toFixed(1)} km (~${Math.round(activeJourney.durationMinutes)} min)`,
    ].join('\n');

    await Share.share({
      title: 'RideWise Journey Details',
      message: summary,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {resumedBanner ? (
        <View style={styles.resumeBanner}>
          <Text style={styles.resumeText}>
            Welcome back to RideWise. Your journey context is preserved if you want to try another provider.
          </Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <ProviderBadge provider={redirect.provider} />
          <Text style={styles.statusPill}>
            {redirect.integrationStatus.replace(/_/g, ' ')}
          </Text>
        </View>

        <Text style={styles.title}>Continue in {redirect.providerDisplayName}</Text>
        <Text style={styles.body}>{redirect.userMessage}</Text>
        <Text style={styles.disclaimer}>{redirect.disclaimer}</Text>

        {activeJourney ? (
          <View style={styles.journeyBox}>
            <Text style={styles.journeyLabel}>Active Journey</Text>
            <Text style={styles.journeyText}>
              Pickup: {activeJourney.pickupName} ({activeJourney.pickupFullAddress})
            </Text>
            <Text style={styles.journeyText}>
              Drop: {activeJourney.destinationName} ({activeJourney.destinationFullAddress})
            </Text>
          </View>
        ) : null}

        <Text style={styles.note}>
          {redirect.pickupTransferSupported && redirect.destinationTransferSupported
            ? 'Pickup & destination passed automatically.'
            : 'Partner approval required for auto prefill — enter or paste locations inside the provider app.'}
        </Text>
      </View>

      <Pressable style={styles.primaryBtn} onPress={launchNativeApp}>
        <Text style={styles.primaryText}>
          {redirect.pickupTransferSupported && redirect.destinationTransferSupported
            ? redirect.bookingMode === 'view_all'
              ? `View All Rides in ${redirect.providerDisplayName}`
              : `Launch ${redirect.providerDisplayName} (Prefilled)`
            : `Open ${redirect.providerDisplayName} App`}
        </Text>
      </Pressable>

      <Pressable
        style={styles.secondaryBtn}
        onPress={() => Linking.openURL(redirect.links.webBookingUrl)}
      >
        <Text style={styles.secondaryText}>Open Official Website Fallback</Text>
      </Pressable>

      {redirect.links.playStoreUrl ? (
        <Pressable
          style={styles.secondaryBtn}
          onPress={() => Linking.openURL(redirect.links.playStoreUrl!)}
        >
          <Text style={styles.secondaryText}>Install / Open on Google Play</Text>
        </Pressable>
      ) : null}

      {activeJourney ? (
        <Pressable style={styles.copyBtn} onPress={shareOrCopyJourneyDetails}>
          <Text style={styles.copyText}>Copy / Share Journey Details</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 20, gap: 14 },
  resumeBanner: { backgroundColor: '#EDE9FE', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#C4B5FD' },
  resumeText: { fontSize: 12, fontWeight: '600', color: '#4C1D95' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, gap: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusPill: { fontSize: 10, fontWeight: '800', color: '#4C1D95', backgroundColor: '#F3E8FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  body: { fontSize: 14, color: '#1E293B', lineHeight: 20, fontWeight: '600' },
  disclaimer: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  journeyBox: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, gap: 4, borderWidth: 1, borderColor: '#E2E8F0' },
  journeyLabel: { fontSize: 11, fontWeight: '800', color: '#4C1D95', textTransform: 'uppercase' },
  journeyText: { fontSize: 12, color: '#334155' },
  note: { fontSize: 12, fontWeight: '700', color: '#4C1D95' },
  primaryBtn: { backgroundColor: '#4C1D95', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 14, paddingVertical: 14, alignItems: 'center', backgroundColor: '#FFFFFF' },
  secondaryText: { color: '#0F172A', fontSize: 14, fontWeight: '600' },
  copyBtn: { borderWidth: 1, borderColor: '#10B981', borderRadius: 14, paddingVertical: 14, alignItems: 'center', backgroundColor: '#ECFDF5' },
  copyText: { color: '#065F46', fontSize: 14, fontWeight: '700' },
});
