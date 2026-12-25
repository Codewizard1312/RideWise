const { withAndroidManifest } = require('@expo/config-plugins');

const PROVIDER_PACKAGES = [
  'com.ubercab',
  'com.olacabs.customer',
  'com.rapido.passenger',
];

const PROVIDER_SCHEMES = ['uber', 'olacabs', 'rapido'];

/**
 * Adds targeted Android <queries> package and scheme visibility for Uber, Ola, and Rapido.
 * Never requests QUERY_ALL_PACKAGES or broad installed-app scanning.
 */
module.exports = function withProviderQueries(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    if (!manifest.queries) {
      manifest.queries = [{}];
    }
    const queryBlock = manifest.queries[0];

    queryBlock.package = queryBlock.package || [];
    for (const pkg of PROVIDER_PACKAGES) {
      const exists = queryBlock.package.some(
        (item) => item.$ && item.$['android:name'] === pkg,
      );
      if (!exists) {
        queryBlock.package.push({ $: { 'android:name': pkg } });
      }
    }

    queryBlock.intent = queryBlock.intent || [];
    for (const scheme of PROVIDER_SCHEMES) {
      const exists = queryBlock.intent.some((intent) =>
        (intent.data || []).some(
          (d) => d.$ && d.$['android:scheme'] === scheme,
        ),
      );
      if (!exists) {
        queryBlock.intent.push({
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          data: [{ $: { 'android:scheme': scheme } }],
        });
      }
    }

    return mod;
  });
};
