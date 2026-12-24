import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { installUpdate, openInBrowser, useInstall, useUpdate, type Install, type Update } from '../services/version';
import { Icon } from './Icon';
import { TextLink } from './TextLink';

function message(update: Update, install: Install): string {
  switch (install.status) {
    case 'downloading':
      return install.percent === null ? 'Baixando…' : `Baixando… ${install.percent}%`;
    case 'ready':
      return `Versão ${update.version} pronta para instalar`;
    case 'failed':
      return 'Não consegui atualizar';
    default:
      return `Tem versão nova (${update.version})`;
  }
}

const ACTIONS = { idle: 'Atualizar', ready: 'Instalar', failed: 'Tentar de novo', downloading: null };

export function UpdateNotice({ className = '' }: { className?: string }) {
  const update = useUpdate();
  const install = useInstall();
  const [blocked, setBlocked] = useState(false);
  if (!update) return null;

  const text = blocked ? 'Não consegui abrir o download' : message(update, install);
  const action = ACTIONS[install.status];
  const browser = () => openInBrowser(update).catch(() => setBlocked(true));

  return (
    <View className={className}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={action ? `${text}. ${action}` : text}
        accessibilityState={{ busy: !action }}
        disabled={!action}
        onPress={() => {
          setBlocked(false);
          installUpdate(update).catch(() => setBlocked(true));
        }}
        className="min-h-touch flex-row items-center gap-3 rounded-control border-[1.5px] border-line bg-surface px-3.5 py-2 active:opacity-70">
        <Icon name="download" tone="primary" size={20} />
        <View className="flex-1">
          <Text className="text-caption text-ink">{text}</Text>
        </View>
        {action && <Text className="text-caption font-extrabold text-primary">{action}</Text>}
      </Pressable>
      {install.status === 'failed' && Platform.OS === 'android' && (
        <TextLink label="Baixar pelo navegador" onPress={browser} />
      )}
    </View>
  );
}
