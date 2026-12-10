import { StyleSheet, Switch, Text, View } from 'react-native';
import { useMobileStore } from '../src/store/mobile-store';

export default function MobileSettingsScreen() {
  const { includeDemoQuotes, setIncludeDemoQuotes } = useMobileStore();

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.title}>Show DEMO Fare Estimates</Text>
          <Text style={styles.sub}>
            Clearly badged DEMO when live partner APIs are unavailable.
          </Text>
        </View>
        <Switch value={includeDemoQuotes} onValueChange={setIncludeDemoQuotes} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  info: { flex: 1, paddingRight: 12 },
  title: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  sub: { marginTop: 2, fontSize: 12, color: '#64748B' },
});
