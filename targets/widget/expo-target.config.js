/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'KiloWidget',
  displayName: 'Kilo Takip',
  deploymentTarget: '17.0',
  // Uygulamayla aynı App Group: bugünün özeti buradan okunur.
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
