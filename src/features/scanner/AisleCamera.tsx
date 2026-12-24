import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Label } from '@/domain/parseLabel';
import { loadScanMode, saveScanMode, type ScanMode } from '@/storage/scanMode';
import { BarcodeLookup } from './BarcodeLookup';
import { LabelScanner } from './LabelScanner';
import { canReadText } from '@/services/ocr';

const MODES: { value: ScanMode; label: string }[] = [
  { value: 'label', label: 'Etiqueta' },
  { value: 'barcode', label: 'Código de barras' },
];

type Props = {
  onLabel: (label: Label, photo: string) => void;
  onBarcode: (code: string, name: string) => void;
  onType: () => void;
  onClose: () => void;
};

export function AisleCamera({ onLabel, onBarcode, onType, onClose }: Props) {
  const [mode, setMode] = useLastScanMode();
  if (!mode) return <View className="flex-1 bg-[#101312]" />;
  const tabs = <Modes value={mode} onChange={setMode} />;

  if (mode === 'barcode') {
    return <BarcodeLookup tabs={tabs} onFound={onBarcode} onType={onType} onClose={onClose} />;
  }
  return (
    <LabelScanner tabs={tabs} onRead={onLabel} onBarcode={() => setMode('barcode')} onType={onType} onClose={onClose} />
  );
}

function useLastScanMode() {
  const [mode, setMode] = useState<ScanMode | null>(null);

  useEffect(() => {
    loadScanMode(canReadText ? 'label' : 'barcode').then(setMode);
  }, []);

  const change = (next: ScanMode) => {
    setMode(next);
    saveScanMode(next);
  };

  return [mode, change] as const;
}

function Modes({ value, onChange }: { value: ScanMode; onChange: (mode: ScanMode) => void }) {
  return (
    <View accessibilityRole="tablist" className="mx-4 mt-1 flex-row rounded-control bg-[#2a302d] p-1">
      {MODES.map((mode) => {
        const selected = mode.value === value;
        return (
          <Pressable
            key={mode.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(mode.value)}
            className={`min-h-touch flex-1 items-center justify-center rounded-[10px] ${selected ? 'bg-white' : ''}`}>
            <Text className={`text-body ${selected ? 'font-bold text-[#15201B]' : 'text-white'}`}>{mode.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
