// GharCart Admin for Android and iPhone: shows the admin web app and gets native new-order alerts through Expo.
import { useEffect, useRef, useState, useCallback } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, View, Text, Pressable, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

const SITE = 'https://gharcart-one.vercel.app';
const HOME = SITE + '/admin/';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
});

// Returns the Expo push token, or an error message the admin app can show.
async function getPushToken() {
  if (!Device.isDevice) return { error: 'Alerts need a real phone.' };
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('orders', { name: 'New orders', importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 250, 250, 250], lightColor: '#c9480a' });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== 'granted') return { error: 'Alerts are off. Allow notifications for GharCart Admin in your phone settings.' };
  try {
    const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    return { token: (await Notifications.getExpoPushTokenAsync({ projectId })).data };
  } catch (e) {
    // Most often: Firebase (FCM) is not set up for this build yet.
    return { error: 'Alerts are not set up for this app yet.' };
  }
}

export default function App() {
  const web = useRef(null);
  const [url, setUrl] = useState(HOME);
  const [canGoBack, setCanGoBack] = useState(false);
  const [offline, setOffline] = useState(false);
  const [starting, setStarting] = useState(true);
  const push = useRef(null);

  // Hand the token to the admin web app, which saves it once the owner is signed in.
  const sendPush = useCallback(() => {
    if (push.current) web.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('expo-push', { detail: ${JSON.stringify(push.current)} })); true;`);
  }, []);

  useEffect(() => {
    getPushToken().then(p => { push.current = p; sendPush(); });
    // The time in the address makes the page reload even when the same order is tapped twice.
    const open = r => { const to = r?.notification?.request?.content?.data?.url; if (!to) return; const [path, hash] = to.split('#'); setUrl(`${SITE}${path}?t=${Date.now()}${hash ? '#' + hash : ''}`); };
    Notifications.getLastNotificationResponseAsync().then(open);
    const tap = Notifications.addNotificationResponseReceivedListener(open);
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack) return false;
      web.current?.goBack();
      return true;
    });
    return () => { tap.remove(); back.remove(); };
  }, [canGoBack, sendPush]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor="#c9480a" />
      {offline ? (
        <View style={styles.offline}>
          <Text style={styles.title}>No internet</Text>
          <Text style={styles.text}>Check your connection, then try again.</Text>
          <Pressable style={styles.btn} onPress={() => { setOffline(false); web.current?.reload(); }}><Text style={styles.btnText}>Try again</Text></Pressable>
        </View>
      ) : null}
      <WebView
        ref={web}
        source={{ uri: url }}
        style={offline ? styles.hidden : styles.web}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        pullToRefreshEnabled
        setSupportMultipleWindows={false}
        onLoadEnd={() => { setStarting(false); sendPush(); }}
        onError={() => setOffline(true)}
        onNavigationStateChange={s => setCanGoBack(s.canGoBack)}
        // Links outside the admin app (WhatsApp, phone calls, the shop) open in their own apps.
        onShouldStartLoadWithRequest={r => {
          if (r.url.startsWith(SITE + '/admin') || r.url.startsWith(SITE + '/api/')) return true;
          Linking.openURL(r.url).catch(() => {});
          return false;
        }}
      />
      {starting && !offline ? (
        // Branded opening screen until the admin page has loaded.
        <View style={styles.splash}>
          <View style={styles.logo}><Text style={styles.logoText}>GC</Text></View>
          <Text style={styles.brand}>GharCart</Text>
          <Text style={styles.tag}>Admin</Text>
          <ActivityIndicator color="#fff" style={{ marginTop: 28 }} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#c9480a', paddingTop: Constants.statusBarHeight },
  web: { flex: 1, backgroundColor: '#fff7f0' },
  hidden: { height: 0, flex: 0 },
  offline: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff7f0' },
  title: { fontSize: 22, fontWeight: '700', color: '#2b1a12' },
  text: { marginTop: 8, color: '#6b5b52', textAlign: 'center' },
  btn: { marginTop: 20, backgroundColor: '#c9480a', borderRadius: 99, paddingHorizontal: 24, paddingVertical: 12 },
  splash: { ...StyleSheet.absoluteFillObject, backgroundColor: '#c9480a', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 96, height: 96, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 40, fontWeight: '800', letterSpacing: 1 },
  brand: { marginTop: 18, color: '#fff', fontSize: 30, fontWeight: '800' },
  tag: { marginTop: 2, color: 'rgba(255,255,255,0.85)', fontSize: 16, fontWeight: '600', letterSpacing: 3, textTransform: 'uppercase' },
  btnText: { color: '#fff', fontWeight: '700' },
});
