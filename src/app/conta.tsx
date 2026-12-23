import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Text, View, type TextInputInstance } from 'react-native';

import { AlertBox } from '../components/Alert';
import { Button } from '../components/Button';
import { DeleteAccountSheet } from '../components/DeleteAccountSheet';
import { Dialog } from '../components/Dialog';
import { Field } from '../components/Field';
import { Header } from '../components/Header';
import { IconButton } from '../components/IconButton';
import { PasswordReset } from '../components/PasswordReset';
import { Screen } from '../components/Screen';
import { Segmented } from '../components/Segmented';
import { SyncLine } from '../components/SyncLine';
import { useKeyboardVisible } from '../components/useKeyboardVisible';
import { useAuth, type User } from '../services/auth';
import { useSyncStatus } from '../services/syncStatus';

export default function Account() {
  const { configured, user, signIn, signUp, signOut } = useAuth();
  const { deletionPending } = useSyncStatus();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const keyboard = useKeyboardVisible();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [visible, setVisible] = useState(false);
  const passwordInput = useRef<TextInputInstance>(null);

  if (!configured) return <Redirect href="/" />;

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setPassword('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não consegui entrar agora');
    } finally {
      setBusy(false);
    }
  };
  const submit = (action: typeof signIn) => () => {
    if (!email.trim() || !password) return setError('Preencha e-mail e senha');
    run(() => action(email, password));
  };

  return (
    <Screen
      header={<Header title="Conta" onBack={() => router.back()} />}
      footer={
        user ? (
          <Button label="Sair da conta" variant="ghost" disabled={busy} onPress={() => run(signOut)} />
        ) : (
          <Button
            label={busy ? 'Aguarde…' : mode === 'in' ? 'Entrar' : 'Criar conta'}
            disabled={busy}
            onPress={submit(mode === 'in' ? signIn : signUp)}
          />
        )
      }>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-3 px-4 pb-4">
        {error && (
          <AlertBox
            title={error}
            message={
              error === 'Cadastro desativado'
                ? 'Criar conta está desligado por enquanto. Suas compras ficam salvas no aparelho.'
                : undefined
            }
          />
        )}
        {user ? (
          <SignedIn user={user} deletionPending={deletionPending} onDelete={() => setDeleting(true)} />
        ) : (
          <>
            {!keyboard && (
              <Text className="text-body text-muted">Entre para guardar uma cópia das compras na nuvem. O app funciona sem conta.</Text>
            )}
            <Segmented<'in' | 'up'>
              value={mode}
              onChange={(next) => {
                setMode(next);
                setError(null);
              }}
              options={[
                { value: 'in', label: 'Entrar' },
                { value: 'up', label: 'Criar conta' },
              ]}
            />
            <Field
              label="E-mail"
              defaultValue={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordInput.current?.focus()}
            />
            <Field
              ref={passwordInput}
              label={mode === 'in' ? 'Senha' : 'Crie uma senha (6 ou mais)'}
              defaultValue={password}
              onChangeText={setPassword}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              returnKeyType="done"
              onSubmitEditing={submit(mode === 'in' ? signIn : signUp)}
              trailing={
                <IconButton name={visible ? 'eye-off' : 'eye'} label={visible ? 'Esconder a senha' : 'Mostrar a senha'} onPress={() => setVisible(!visible)} />
              }
            />
            {mode === 'in' && <PasswordReset key={email} email={email} label="Esqueci minha senha" />}
          </>
        )}
      </ScrollView>
      {deleting && user && (
        <DeleteAccountSheet
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            setDeleting(false);
            setDeleted(true);
          }}
        />
      )}
      {deleted && (
        <Dialog
          title="Conta excluída"
          message="A cópia na nuvem foi apagada. Suas compras continuam neste aparelho."
          onClose={() => setDeleted(false)}>
          <Button label="Entendi" onPress={() => setDeleted(false)} />
        </Dialog>
      )}
    </Screen>
  );
}

function SignedIn({ user, deletionPending, onDelete }: { user: User; deletionPending: boolean; onDelete: () => void }) {
  return (
    <>
      {deletionPending && (
        <AlertBox
          title="A exclusão não terminou"
          message="Parte da cópia na nuvem pode já ter sido apagada. Toque em Excluir conta para terminar."
        />
      )}
      <View className="gap-2 rounded-card bg-surface p-4">
        <View>
          <Text className="text-caption text-muted">Conectado como</Text>
          <Text className="text-item font-semibold text-ink">{user.email}</Text>
        </View>
        <SyncLine />
        <Text className="text-caption text-muted">Ao sair, as compras continuam neste aparelho.</Text>
      </View>
      <PasswordReset email={user.email ?? ''} label="Trocar senha" />
      <Button label="Excluir conta" icon="user-x" variant="danger" className="mt-4" onPress={onDelete} />
    </>
  );
}
