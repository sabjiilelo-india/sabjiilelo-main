import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { mapPickerHtml, parseMapMessage } from '@sabjiilelo/shared';

/**
 * OpenStreetMap with a fixed centre pin. The shopper drags (or taps) the map to put the pin on their
 * door; onMove reports the pin position after each movement. Remount it (change `key`) to recentre.
 */
export function MapPicker({ lat, lng, onMove, style }: { lat: number; lng: number; onMove: (lat: number, lng: number) => void; style?: StyleProp<ViewStyle> }) {
  // The start position is baked into the page once; later movement comes from the map itself.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => mapPickerHtml({ lat, lng }), []);
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: '#eef3ea' }, style]}>
      <WebView
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://sabjiilelo.local/' }}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled
        onMessage={(e) => {
          const m = parseMapMessage(e.nativeEvent.data);
          if (m?.type === 'move' && typeof m.lat === 'number' && typeof m.lng === 'number') onMove(m.lat, m.lng);
        }}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      />
    </View>
  );
}
