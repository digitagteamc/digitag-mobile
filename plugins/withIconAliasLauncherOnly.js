const { withAndroidManifest } = require('@expo/config-plugins');

// expo-alternate-app-icons copies the app's https deep links onto every
// launcher alias, while MainActivity keeps them too. Two enabled components
// matching the same link can make Android ask "Open with DigiTag / DigiTag".
// MainActivity is never disabled, so the aliases only need the launcher entry.
// Listed before expo-alternate-app-icons in app.json: manifest mods run in
// reverse order, so this runs after the aliases exist.
module.exports = function withIconAliasLauncherOnly(config) {
    return withAndroidManifest(config, (config) => {
        const app = config.modResults.manifest.application?.[0];
        for (const alias of app?.['activity-alias'] ?? []) {
            alias['intent-filter'] = (alias['intent-filter'] ?? []).filter((f) =>
                f.action?.some((a) => a.$['android:name'] === 'android.intent.action.MAIN'));
        }
        return config;
    });
};
