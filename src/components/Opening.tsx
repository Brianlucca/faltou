import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

const TOTAL_MS = 1150;
const FADE_MS = 180;
// Igual ao imageWidth da splash em app.json, para o carrinho não pular na troca.
const SIZE = 200;
const LAYER = { position: 'absolute', width: SIZE, height: SIZE } as const;

function useReveal(delay: number) {
  const value = useSharedValue(0);
  useEffect(() => {
    value.set(withDelay(delay, withTiming(1, { duration: 280 })));
  }, [delay, value]);
  return value;
}

function useFall(delay: number) {
  const value = useReveal(delay);
  return useAnimatedStyle(() => ({
    opacity: Math.min(1, value.get() * 4),
    transform: [{ translateY: -70 + 162 * value.get() * value.get() }, { rotate: `${20 * value.get()}deg` }],
  }));
}

export function Opening({ onDone }: { onDone: () => void }) {
  const firstStyle = useFall(60);
  const secondStyle = useFall(220);
  const missing = useReveal(480);
  const name = useReveal(600);
  const screen = useSharedValue(1);

  useEffect(() => {
    screen.set(withDelay(TOTAL_MS - FADE_MS, withTiming(0, { duration: FADE_MS })));
  }, [screen]);

  useEffect(() => {
    const timer = setTimeout(onDone, TOTAL_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  const screenStyle = useAnimatedStyle(() => ({ opacity: screen.get() }));
  const missingStyle = useAnimatedStyle(() => ({
    opacity: missing.get(),
    transform: [{ translateY: -36 * (1 - missing.get()) }],
  }));
  const nameStyle = useAnimatedStyle(() => ({ opacity: name.get() }));

  return (
    <Animated.View
      accessibilityViewIsModal
      style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }, screenStyle]}>
      <StatusBar style="light" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Faltou. Pular abertura"
        onPress={onDone}
        className="flex-1 items-center justify-center bg-brand">
        <View style={{ width: SIZE, height: SIZE }}>
          {/* Os itens caem atrás do carrinho e somem dentro do cesto. */}
          <Animated.View style={[{ position: 'absolute', left: 74, top: 0 }, firstStyle]}>
            <View className="h-7 w-7 rounded-tag bg-on-brand" />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', left: 116, top: 0 }, secondStyle]}>
            <View className="h-7 w-7 rounded-tag bg-on-brand" />
          </Animated.View>
          <Image
            source={require('../../assets/images/splash-icon.png')}
            fadeDuration={0}
            onLoadEnd={() => SplashScreen.hideAsync()}
            style={LAYER}
          />
          <Animated.Image
            source={require('../../assets/images/splash-slot.png')}
            fadeDuration={0}
            style={[LAYER, missingStyle]}
          />
        </View>
        <Animated.View style={[{ position: 'absolute', top: '50%', marginTop: 92 }, nameStyle]}>
          <Text maxFontSizeMultiplier={1.4} className="text-title font-extrabold text-on-brand">
            Faltou
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
