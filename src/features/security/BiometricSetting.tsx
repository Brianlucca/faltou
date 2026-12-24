import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, Switch, Text, View } from 'react-native';

import { authenticate, biometricState, excuseNextLeave, saveLock, useLockEnabled, type BiometricState } from '@/services/appLock';
import { Button } from '@/shared/ui/Button';
import { useColors } from '@/shared/theme/theme';

const HINTS: Record<Exclude<BiometricState, 'ready'>, string> = {
  notEnrolled: 'Cadastre uma digital nos ajustes do aparelho para ligar.',
  unavailable: 'Este aparelho não tem leitor de digital.',
};

function openSecuritySettings(): void {
  excuseNextLeave();
  if (Platform.OS !== 'android') Linking.openSettings();
  else Linking.sendIntent('android.settings.SECURITY_SETTINGS').catch(() => Linking.openSettings());
}

export function BiometricSetting() {
  const enabled = useLockEnabled();
  const colors = useColors();
  const [state, setState] = useState<BiometricState | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const check = () => biometricState().then(setState, () => setState('unavailable'));
    check();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') check();
    });
    return () => subscription.remove();
  }, []);

  const toggle = async (value: boolean) => {
    setFailed(false);
    try {
      const result = await authenticate(value ? 'Ligar o bloqueio' : 'Desligar o bloqueio', !value);
      if (result === 'ok' || (!value && result === 'unprotected')) await saveLock(value);
    } catch {
      setFailed(true);
    }
  };

  const hint = state && state !== 'ready' ? HINTS[state] : enabled ? 'Ligado.' : 'Pede a digital ao abrir o app.';

  return (
    <View className="gap-2.5">
      <View className="min-h-touch flex-row items-center gap-3 rounded-card bg-surface p-4">
        <View className="flex-1">
          <Text className="text-item font-semibold text-ink">Bloquear com digital</Text>
          <Text className="text-caption text-muted">{hint}</Text>
        </View>
        <Switch
          accessibilityLabel="Bloquear com digital"
          value={enabled}
          disabled={!enabled && state !== 'ready'}
          onValueChange={toggle}
          trackColor={{ true: colors.primary }}
        />
      </View>
      {failed && <Text className="text-caption text-missing">Não consegui mudar o bloqueio. Tente de novo.</Text>}
      {state === 'notEnrolled' && <Button label="Abrir ajustes" variant="ghost" onPress={openSecuritySettings} />}
    </View>
  );
}
