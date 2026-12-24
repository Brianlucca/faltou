import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { useIsFocused } from 'expo-router';
import { use, useEffect, useRef, type ReactNode } from 'react';
import { AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { excuseNextLeave } from '@/services/appLock';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Header } from '@/shared/ui/Header';
import { IconButton } from '@/shared/ui/IconButton';
import { LockedContext } from '@/shared/hooks/LockedContext';
import { useIdleOff } from '@/shared/hooks/useIdleOff';

const REPEAT_AFTER = 2000;
const OFF_AFTER = 60_000;

type Props = {
  title: string;
  types?: BarcodeType[];
  onScan?: (code: string) => void;
  onPhoto?: (uri: string) => void;
  tabs?: ReactNode;
  onClose: () => void;
  frame: 'square' | 'wide';
  hint: ReactNode;
  footer: ReactNode;
  deniedMessage: string;
  fallbacks: ReactNode;
};

const CORNERS = [
  'left-0 top-0 border-l-[6px] border-t-[6px]',
  'right-0 top-0 border-r-[6px] border-t-[6px]',
  'bottom-0 left-0 border-b-[6px] border-l-[6px]',
  'bottom-0 right-0 border-b-[6px] border-r-[6px]',
];

export function CameraScan(props: Props) {
  const insets = useSafeAreaInsets();
  const [permission, request, check] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const shooting = useRef(false);
  const last = useRef({ code: '', at: 0 });
  const focused = useIsFocused();
  const locked = use(LockedContext);
  const visible = focused && !locked;
  const { idle, touch, wake } = useIdleOff(visible && !!permission?.granted, OFF_AFTER);
  const live = visible && !idle;

  useEffect(() => {
    if (!permission || permission.granted || !permission.canAskAgain) return;
    excuseNextLeave();
    request();
  }, [permission, request]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [check]);

  const openSettings = () => {
    excuseNextLeave();
    Linking.openSettings();
  };

  const shoot = async () => {
    if (shooting.current) return;
    shooting.current = true;
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 0.8, shutterSound: false });
      if (photo) props.onPhoto?.(photo.uri);
    } catch {
    } finally {
      shooting.current = false;
    }
  };

  const scan = ({ data }: { data: string }) => {
    const now = Date.now();
    if (data === last.current.code && now - last.current.at < REPEAT_AFTER) return;
    if (data !== last.current.code) touch();
    last.current = { code: data, at: now };
    props.onScan?.(data);
  };

  const noteTouch = () => {
    touch();
    return false;
  };

  if (!permission?.granted) {
    return (
      <View className="flex-1 bg-bg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}>
        <Header title={props.title} onBack={props.onClose} />
        {props.tabs}
        <EmptyState icon="camera-off" title="Sem acesso à câmera" message={props.deniedMessage} />
        <View className="gap-2.5 px-4">
          <Button label="Abrir ajustes" onPress={openSettings} />
          {props.fallbacks}
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#101312]" onStartShouldSetResponderCapture={noteTouch}>
      {live && (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: props.types ?? [] }}
          onBarcodeScanned={props.onScan ? scan : undefined}
        />
      )}
      <View className="flex-row items-center gap-3 bg-black/60 px-4 pb-2" style={{ paddingTop: insets.top + 8 }}>
        <IconButton name="x" label="Fechar câmera" onPress={props.onClose} onCamera />
        <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-white">
          {props.title}
        </Text>
      </View>
      {props.tabs}
      <View className="flex-1 items-center justify-center">
        {idle ? (
          <View className="items-center gap-3 px-4">
            <Text className="text-center text-body text-white">Câmera desligada para poupar bateria.</Text>
            <Button label="Ligar a câmera" icon="camera" onPress={wake} />
          </View>
        ) : (
          <View className={props.frame === 'square' ? 'h-[250px] w-[250px]' : 'h-[200px] w-[300px]'}>
            {CORNERS.map((corner) => (
              <View key={corner} className={`absolute h-11 w-11 border-tag ${corner}`} />
            ))}
          </View>
        )}
      </View>
      <View className="gap-3 bg-black/70 px-4 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
        {!idle && <Text className="text-center text-body text-white">{props.hint}</Text>}
        {props.onPhoto && live && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fotografar etiqueta"
            onPress={shoot}
            className="h-[76px] w-[76px] items-center justify-center self-center rounded-full border-4 border-white active:opacity-70">
            <View className="h-[58px] w-[58px] rounded-full bg-tag" />
          </Pressable>
        )}
        {props.footer}
      </View>
    </View>
  );
}
