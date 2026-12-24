import { Text, View } from 'react-native';

export function AlertBox({ title, message }: { title: string; message?: string }) {
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="rounded-control border-2 border-missing bg-missing-soft px-3.5 py-3">
      <Text className="text-body font-extrabold text-ink">{title}</Text>
      {message && <Text className="text-body text-ink">{message}</Text>}
    </View>
  );
}
