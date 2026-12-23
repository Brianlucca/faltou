const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'E-mail inválido',
  'auth/invalid-credential': 'E-mail ou senha incorretos',
  'auth/user-not-found': 'E-mail ou senha incorretos',
  'auth/wrong-password': 'E-mail ou senha incorretos',
  'auth/email-already-in-use': 'Esse e-mail já tem conta',
  'auth/admin-restricted-operation': 'Cadastro desativado',
  'auth/weak-password': 'A senha precisa de pelo menos 6 caracteres',
  'auth/account-exists-with-different-credential': 'Esse e-mail já tem conta. Entre com e-mail e senha.',
  'auth/user-mismatch': 'Escolha a mesma conta em que você entrou',
  'auth/requires-recent-login': 'Saia, entre de novo e repita',
  'auth/user-disabled': 'Essa conta está desativada',
  'auth/network-request-failed': 'Sem internet',
  'auth/too-many-requests': 'Muitas tentativas. Espere um pouco.',
};

export function authMessage(error: unknown, fallback = 'Não consegui entrar agora'): string {
  const code = (error as { code?: unknown } | null)?.code;
  return (typeof code === 'string' && MESSAGES[code]) || fallback;
}
