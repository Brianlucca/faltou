import type { SyncStatus } from '../services/syncStatus';

export function syncText({ syncing, lastSuccessAt, error, deletionPending }: SyncStatus): string {
  if (deletionPending) return 'Cópia na nuvem pausada: a exclusão da conta não terminou.';
  if (syncing) return 'Copiando para a nuvem…';
  if (error) return error;
  if (lastSuccessAt === null) return 'Cópia na nuvem: ainda não feita nesta abertura.';
  const time = new Date(lastSuccessAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `Cópia na nuvem em dia (${time}).`;
}
