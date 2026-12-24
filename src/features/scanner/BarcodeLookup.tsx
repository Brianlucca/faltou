import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { lookupBarcode } from '@/services/barcode';
import { BarcodeScanner } from './BarcodeScanner';
import { useColors } from '@/shared/theme/theme';

type Props = {
  onFound: (code: string, name: string) => void;
  onType: () => void;
  onClose: () => void;
  tabs?: ReactNode;
};

export function BarcodeLookup({ onFound, onType, onClose, tabs }: Props) {
  const [searching, setSearching] = useState(false);
  const busy = useRef(false);
  const active = useRef(true);
  const colors = useColors();

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const read = async (code: string) => {
    if (busy.current) return;
    busy.current = true;
    setSearching(true);
    const known = await lookupBarcode(code).catch(() => null);
    if (active.current) onFound(code, known?.name ?? '');
  };

  return (
    <View className="flex-1">
      <BarcodeScanner onCode={read} onType={onType} onClose={onClose} tabs={tabs} />
      {searching && (
        <View accessibilityLiveRegion="polite" className="absolute inset-x-8 top-1/3 items-center gap-2 rounded-card bg-surface p-4">
          <ActivityIndicator color={colors.primary} />
          <Text className="text-body text-ink">Procurando o nome…</Text>
        </View>
      )}
    </View>
  );
}
