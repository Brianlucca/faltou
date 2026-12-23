import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

const TOTAL_MS = 1150;
const FADE_MS = 180;

function useReveal(delay: number) {
  const value = useSharedValue(0);
  useEffect(() => {
    value.set(withDelay(delay, withTiming(1, { duration: 250 })));
  }, [delay, value]);
  return value;
}

export function Opening({ onDone }: { onDone: () => void }) {
  const first = useReveal(100);
  const second = useReveal(260);
  const missing = useReveal(460);
  const name = useReveal(560);
  const screen = useSharedValue(1);

  useEffect(() => {
    screen.set(withDelay(TOTAL_MS - FADE_MS, withTiming(0, { duration: FADE_MS })));
  }, [screen]);

  useEffect(() => {
    const timer = setTimeout(onDone, TOTAL_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  const screenStyle = useAnimatedStyle(() => ({ opacity: screen.get() }));
  const firstStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: first.get() }] }));
  const secondStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: second.get() }] }));
  const missingStyle = useAnimatedStyle(() => ({
    opacity: missing.get(),
    transform: [{ scale: 1.3 - 0.3 * missing.get() }],
  }));
  const nameStyle = useAnimatedStyle(() => ({ opacity: name.get() }));

  return (
    <Animated.View
      accessibilityViewIsModal
      onLayout={() => SplashScreen.hideAsync()}
      style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }, screenStyle]}>
      <StatusBar style="light" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Faltou. Pular abertura"
        onPress={onDone}
        className="flex-1 items-center justify-center bg-brand">
        {/* Mesmas medidas de docs/design/logo.svg, na escala da splash */}
        <View style={{ width: 132, height: 117 }}>
          <View
            className="flex-1 bg-tag"
            style={{ borderTopLeftRadius: 10, borderBottomLeftRadius: 10, borderTopRightRadius: 28, borderBottomRightRadius: 28 }}
          />
          <View className="absolute h-4 w-4 rounded-full bg-brand" style={{ left: 9, top: 50.5 }} />
          <Animated.View style={[{ position: 'absolute', left: 33, top: 18.5, transformOrigin: 'left' }, firstStyle]}>
            <View className="rounded-tag bg-brand" style={{ width: 83, height: 18 }} />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', left: 33, top: 50, transformOrigin: 'left' }, secondStyle]}>
            <View className="rounded-tag bg-brand" style={{ width: 63, height: 18 }} />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', left: 33, top: 81 }, missingStyle]}>
            <View className="rounded-tag border-dashed border-brand-missing" style={{ width: 83, height: 18, borderWidth: 4 }} />
          </Animated.View>
        </View>
        <Animated.View style={[{ position: 'absolute', top: '50%', marginTop: 80 }, nameStyle]}>
          <Text maxFontSizeMultiplier={1.4} className="text-title font-extrabold text-on-brand">
            Faltou
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
