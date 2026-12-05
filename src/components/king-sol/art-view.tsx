import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { ART_HEIGHT, SOL_CSS, SOL_SCRIPT, type SolOrder } from './art';

const PAGE = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}${SOL_CSS}</style></head>
<body><div id="sol"></div><script>${SOL_SCRIPT}
window.sol = window.mountKingSol(document.getElementById('sol'));</script></body></html>`;

/** King Sol and his box. Phones run the same rig as the web, in a see-through web view that takes no touches. */
export function SolArt({ order }: { order: SolOrder }) {
  const view = useRef<WebView<object>>(null);
  const latest = useRef(order);
  const tell = useCallback(() => view.current?.injectJavaScript(`window.sol&&window.sol.set(${JSON.stringify(latest.current)});true;`), []);
  useEffect(() => {
    latest.current = order;
    tell();
  }, [order, tell]);
  return (
    <View pointerEvents="none" style={styles.frame}>
      <WebView<object>
        ref={view}
        source={{ html: PAGE }}
        originWhitelist={['about:blank']}
        onLoadEnd={tell}
        style={styles.clear}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        androidLayerType="hardware"
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({ frame: { height: ART_HEIGHT }, clear: { backgroundColor: 'transparent' } });
