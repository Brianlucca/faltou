import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { useAuth } from '@/services/auth';
import { AlertBox } from '@/shared/ui/Alert';
import { TextLink } from '@/shared/ui/TextLink';

type Status = 'idle' | 'sending' | 'sent' | { error: string };

export function PasswordReset({ email, label }: { email: string; label: string }) {
  const { resetPassword } = useAuth();
  const [status, setStatus] = useState<Status>('idle');
  const busy = useRef(false);

  const send = async () => {
    if (busy.current) return;
    if (!email.trim()) return setStatus({ error: 'Digite o e-mail para receber o link' });
    busy.current = true;
    setStatus('sending');
    try {
      await resetPassword(email);
      setStatus('sent');
    } catch (failure) {
      setStatus({ error: failure instanceof Error ? failure.message : 'Não consegui enviar o link agora' });
    } finally {
      busy.current = false;
    }
  };

  return (
    <View className="gap-2">
      <TextLink label={status === 'sending' ? 'Enviando…' : label} onPress={send} />
      {status === 'sent' && (
        <Text accessibilityLiveRegion="polite" className="rounded-control bg-surface2 px-3.5 py-3 text-body text-ink">
          Se existir conta com esse e-mail, enviamos o link. Veja também o spam.
        </Text>
      )}
      {typeof status === 'object' && <AlertBox title={status.error} />}
    </View>
  );
}
