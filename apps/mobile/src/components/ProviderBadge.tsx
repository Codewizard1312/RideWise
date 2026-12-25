import { Image, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import type { ProviderId } from '@ridewise/shared-types';

const PROVIDER_IMAGES: Record<ProviderId, ImageSourcePropType> = {
  uber: require('../../assets/providers/uber.png'),
  ola: require('../../assets/providers/ola.png'),
  rapido: require('../../assets/providers/rapido.png'),
};

const PROVIDER_ALT: Record<ProviderId, string> = {
  uber: 'Uber official logo',
  ola: 'Ola official logo',
  rapido: 'Rapido official logo',
};

export function ProviderBadge({ provider }: { provider: ProviderId }) {
  const isRapido = provider === 'rapido';
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={PROVIDER_ALT[provider]}
      style={[styles.tile, isRapido ? styles.rapidoTile : styles.lightTile]}
    >
      <Image
        source={PROVIDER_IMAGES[provider]}
        resizeMode="contain"
        style={isRapido ? styles.rapidoImage : styles.wordmarkImage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    height: 36,
    minWidth: 58,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  lightTile: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  rapidoTile: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FDE047',
  },
  wordmarkImage: {
    width: 44,
    height: 20,
  },
  rapidoImage: {
    width: 60,
    height: 26,
  },
});
