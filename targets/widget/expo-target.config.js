/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'KiloWidget',
  displayName: 'Kilo Takip',
  deploymentTarget: '17.0',
  // assets/gorsel/water_bottle.webp ile aynı görsel
  images: { WaterBottle: './water_bottle.png' },
  // Uygulamayla aynı App Group: bugünün özeti buradan okunur.
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
