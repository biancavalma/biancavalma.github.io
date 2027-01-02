// Overlap for iPhone: the live Overlap web app inside a native shell,
// with Apple notifications and notification taps that open the right day.
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Share, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { File } from 'expo-file-system';
import * as SplashScreen from 'expo-splash-screen';
import { WebView as RNWebView, type WebViewMessageEvent } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import * as Notifications from 'expo-notifications';
import { Contact, ContactField, requestPermissionsAsync as contactsPermission } from 'expo-contacts';
import * as Device from 'expo-device';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const APP_URL: string = (Constants.expoConfig?.extra?.appUrl as string) || 'https://example.com';
const ORIGIN = new URL(APP_URL).origin;
// the library's combined iOS/Android/Windows prop types cancel out under React 19's types; the props below are all iOS ones it supports
type WebViewHandle = { injectJavaScript: (js: string) => void; reload: () => void };
const WebView = RNWebView as unknown as React.ComponentType<Record<string, unknown> & { ref?: React.Ref<WebViewHandle> }>;
const BG = '#FFF6F9';
const INK = '#2A1420';
const PINK = '#FF8FB8';
const NIGHT = '#26262A';

// the launch screen (the two pins) stays about a second, then fades into the app
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: true, duration: 200 });

// show alerts even while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// tells the page it runs inside the iPhone app, before any of its code runs
const BRIDGE = `
  window.OverlapNative = { platform: ${JSON.stringify(Platform.OS)}, contacts: true, contactsv: 2, share: true, safe: true, photo: true, haptic: true, speech: true };
  true;
`;

type Msg = { dark?: boolean; type: 'ready' | 'theme' | 'push-state' | 'push-request' | 'open-external' | 'contacts' | 'share' | 'haptic' | 'listen-start' | 'listen-stop'; url?: string; text?: string; id?: number; k?: string; lang?: string };

// Phone numbers from the contacts, only when the person taps "Find friends in contacts".
// Names stay on the phone: only the numbers go to Overlap, to find who is already on it.
async function contactNumbers(names = false) {
  const p = await contactsPermission();
  if (p.status !== 'granted') return { state: 'denied' };
  const all = await Contact.getAllDetails(names ? [ContactField.PHONES, ContactField.FULL_NAME] : [ContactField.PHONES], { limit: 20000 });
  const numbers: string[] = [];
  // with names (the Invite sheet): each contact's name and numbers, so friends not on Overlap can be invited one by one
  const people: { n: string; p: string[] }[] = [];
  for (const c of all as any[]) {
    const ps: string[] = [];
    for (const ph of c.phones || []) if (ph && ph.number) ps.push(String(ph.number).slice(0, 30));
    numbers.push(...ps);
    if (names && ps.length && c.fullName) people.push({ n: String(c.fullName).slice(0, 60), p: ps.slice(0, 4) });
  }
  return { state: 'granted', numbers: Array.from(new Set(numbers)).slice(0, 10000), ...(names ? { people: people.slice(0, 10000) } : {}) };
}

async function permission(): Promise<'granted' | 'denied' | 'default'> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'default' : 'denied';
}

async function pushToken(ask: boolean): Promise<{ state: string; token?: string }> {
  if (!Device.isDevice) return { state: 'unsupported' };
  let state = await permission();
  if (state === 'default' && ask) {
    const r = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
    state = r.granted ? 'granted' : 'denied';
  }
  if (state !== 'granted') return { state };
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const t = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  return { state, token: t.data };
}

export default function App() {
  const web = useRef<WebViewHandle>(null);
  const [uri, setUri] = useState(APP_URL);
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState(0);
  // night or light: the phone's setting until the page says which one it shows (Settings > Night mode: Automatic, Light or Night)
  const scheme = useColorScheme();
  const [dark, setDark] = useState(scheme === 'dark');
  // hide the pins after about a second, or after up to 3 seconds if the page is still loading
  const [loaded, setLoaded] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setMinDone(true), 1000);
    const b = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  useEffect(() => {
    if (minDone && (loaded || failed)) SplashScreen.hideAsync().catch(() => {});
  }, [minDone, loaded, failed]);
  const last = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  const reply = useCallback((id: number | undefined, data: object) => {
    const js = `window.__ovNative && window.__ovNative(${JSON.stringify(id ?? 0)}, ${JSON.stringify(data)}); true;`;
    web.current?.injectJavaScript(js);
  }, []);

  // open the page an alert points to, like a day where you overlap
  useEffect(() => {
    if (!last) return;
    const id = last.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;
    const path = String(last.notification.request.content.data?.url || '/');
    const target = new URL(path, APP_URL).href;
    if (new URL(target).origin !== ORIGIN) return;
    setUri(target);
    web.current?.injectJavaScript(`location.href = ${JSON.stringify(target)}; true;`);
  }, [last]);

  // Share > Overlap in another app: iOS copies the screenshot or PDF into the app's inbox and opens Overlap with its address.
  // The file goes to the page, which reads it on the phone; the copy is deleted right away.
  const [shared, setShared] = useState<{ data: string; name: string } | null>(null);
  const openFile = useCallback(async (url: string) => {
    const ext = (url.split('?')[0].split('.').pop() || '').toLowerCase();
    const mime = ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', heic: 'image/heic', pdf: 'application/pdf' } as Record<string, string>)[ext];
    if (!mime) return;
    try {
      const f = new File(url);
      const ok = (f.size || 0) > 0 && (f.size || 0) < 15 * 1024 * 1024;
      const data = ok ? await f.base64() : '';
      try {
        if (url.includes('/Inbox/')) f.delete();
      } catch {}
      if (data) setShared({ data: `data:${mime};base64,${data}`, name: `shared.${ext}` });
    } catch {}
  }, []);
  // once the page is up, hand it over (it waits by itself for the sign-in)
  useEffect(() => {
    if (!shared || !ready) return;
    web.current?.injectJavaScript(`window.__ovShot && window.__ovShot(${JSON.stringify(shared.data)}, ${JSON.stringify(shared.name)}); true;`);
    setShared(null);
  }, [shared, ready]);

  // a link to the Overlap website (an invite, a trip, a group plan) or overlap://?i=… opens that page inside the app
  const openLink = useCallback((url: string | null | undefined) => {
    if (!url) return;
    if (url.startsWith('file:')) {
      openFile(url);
      return;
    }
    let target: string;
    try {
      const u = new URL(url);
      if (u.protocol === 'overlap:') target = new URL('/' + u.search + u.hash, APP_URL).href;
      else if (u.origin === ORIGIN) target = u.href;
      else return;
    } catch {
      return;
    }
    if (target === APP_URL || target === APP_URL + '/') return;
    setUri(target);
    web.current?.injectJavaScript(`location.href = ${JSON.stringify(target)}; true;`);
  }, [openFile]);
  useEffect(() => {
    Linking.getInitialURL().then(openLink).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => openLink(e.url));
    return () => sub.remove();
  }, [openLink]);

  // the mic in "New trip": the phone listens and the words go straight into the box, as they are said
  const speech = useCallback((d: object) => {
    web.current?.injectJavaScript(`window.__ovSpeech && window.__ovSpeech(${JSON.stringify(d)}); true;`);
  }, []);
  useEffect(() => {
    const subs = [
      ExpoSpeechRecognitionModule.addListener('start', () => speech({ kind: 'start' })),
      ExpoSpeechRecognitionModule.addListener('end', () => speech({ kind: 'end' })),
      ExpoSpeechRecognitionModule.addListener('result', (ev: any) => speech({ kind: 'result', text: String(ev?.results?.[0]?.transcript || ''), final: !!ev?.isFinal })),
      ExpoSpeechRecognitionModule.addListener('error', (ev: any) => speech({ kind: 'error', error: String(ev?.error || ''), msg: String(ev?.message || '').slice(0, 160) })),
    ];
    return () => subs.forEach((x) => x.remove());
  }, [speech]);

  const onMessage = useCallback(
    async (e: WebViewMessageEvent) => {
      // only Overlap's own pages may use the phone (contacts, alerts)
      const from = e.nativeEvent.url || '';
      if (from !== ORIGIN && !from.startsWith(ORIGIN + '/')) return;
      let m: Msg;
      try {
        m = JSON.parse(e.nativeEvent.data);
      } catch {
        return;
      }
      // the page has the calendar on screen: the launch picture can go now
      if (m.type === 'ready') {
        setReady(true);
        return;
      }
      // the page says whether it shows light or night, so the strip under the clock matches it
      if (m.type === 'theme') {
        setDark(!!m.dark);
        return;
      }
      if (m.type === 'open-external' && m.url && /^(https?|mailto|tel|sms):/i.test(m.url)) {
        Linking.openURL(m.url).catch(() => {});
        return;
      }
      // a small tap on the phone when something is saved, removed or accepted
      if (m.type === 'haptic') {
        (m.k === 'success'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        ).catch(() => {});
        return;
      }
      if (m.type === 'listen-start') {
        try {
          const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
          if (!p.granted) {
            speech({ kind: 'error', error: 'not-allowed' });
            return;
          }
          ExpoSpeechRecognitionModule.start({ lang: m.lang || 'en-US', interimResults: true, continuous: false, addsPunctuation: true });
        } catch (e: any) {
          speech({ kind: 'error', error: 'failed', msg: String((e && e.message) || e).slice(0, 160) });
        }
        return;
      }
      if (m.type === 'listen-stop') {
        try {
          ExpoSpeechRecognitionModule.stop();
        } catch {}
        return;
      }
      if (m.type === 'share' && m.text) {
        Share.share({ message: String(m.text).slice(0, 4000) }).catch(() => {});
        return;
      }
      if (m.type === 'contacts') {
        try {
          reply(m.id, await contactNumbers(m.k === 'names'));
        } catch (e: any) {
          reply(m.id, { state: 'error', msg: String((e && e.message) || e).slice(0, 160) });
        }
        return;
      }
      if (m.type === 'push-state' || m.type === 'push-request') {
        try {
          reply(m.id, await pushToken(m.type === 'push-request'));
        } catch {
          reply(m.id, { state: 'error' });
        }
      }
    },
    [reply, speech]
  );

  // Overlap pages stay inside the app; anything else opens in Safari
  const onNav = useCallback((r: ShouldStartLoadRequest) => {
    if (r.url === ORIGIN || r.url.startsWith(ORIGIN + '/') || r.url.startsWith('about:') || r.url.startsWith('blob:') || r.url.startsWith('data:')) return true;
    if (r.isTopFrame === false) return true;
    Linking.openURL(r.url).catch(() => {});
    return false;
  }, []);

  if (failed) {
    return (
      <View style={s.center}>
        <StatusBar style="dark" />
        <Text style={s.title}>No connection</Text>
        <Text style={s.hint}>Overlap needs the internet to show your friends' plans.</Text>
        <Pressable
          style={s.btn}
          onPress={() => {
            setFailed(false);
            setKey((k) => k + 1);
          }}
        >
          <Text style={s.btnText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    // the page always starts below the status bar, on every iPhone
    <SafeAreaProvider>
    <SafeAreaView style={[s.root, dark && s.night]} edges={['top']}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <WebView
        key={key}
        ref={web}
        source={{ uri }}
        style={[s.root, dark && s.night]}
        originWhitelist={['*']}
        injectedJavaScriptBeforeContentLoaded={BRIDGE}
        onMessage={onMessage}
        onShouldStartLoadWithRequest={onNav}
        onError={() => setFailed(true)}
        onLoadEnd={() => setLoaded(true)}
        onContentProcessDidTerminate={() => web.current?.reload()}
        startInLoadingState
        renderLoading={() => (
          <View style={[s.center, s.launch, dark && s.night, StyleSheet.absoluteFill]}>
            <ActivityIndicator color={PINK} size="large" />
          </View>
        )}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        bounces={false}
        overScrollMode="never"
        allowsBackForwardNavigationGestures={false}
        allowsInlineMediaPlayback
        sharedCookiesEnabled
        domStorageEnabled
        hideKeyboardAccessoryView
        keyboardDisplayRequiresUserAction={false}
        setSupportMultipleWindows={false}
        decelerationRate="normal"
      />
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  night: { backgroundColor: NIGHT },
  launch: { backgroundColor: '#FBEDEF' },
  center: { flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  title: { fontSize: 22, fontWeight: '700', color: INK },
  hint: { fontSize: 15, color: '#665b7d', textAlign: 'center' },
  btn: { marginTop: 8, backgroundColor: PINK, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 28 },
  btnText: { fontSize: 17, fontWeight: '700', color: INK },
});
