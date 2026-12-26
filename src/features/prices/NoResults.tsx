import type { ComponentProps } from 'react';

import { EmptyState } from '@/shared/ui/EmptyState';
import { TextLink } from '@/shared/ui/TextLink';

import type { Filter } from './filterProducts';
import { TRENDS } from './priceText';

const EMPTY_FILTER = {
  up: { title: 'Nada subiu', message: 'Nenhum produto ficou mais caro que da vez anterior.' },
  down: { title: 'Nada baixou', message: 'Nenhum produto ficou mais barato que da vez anterior.' },
};

type Props = {
  query: string;
  filter: Filter;
  foundInAll: boolean;
  refreshControl: ComponentProps<typeof EmptyState>['refreshControl'];
  onClearQuery: () => void;
  onShowAll: () => void;
};

export function NoResults({ query, filter, foundInAll, refreshControl, onClearQuery, onShowAll }: Props) {
  if (filter === 'all' || (query && !foundInAll)) {
    return (
      <EmptyState icon="search" refreshControl={refreshControl} title={`Nada com “${query}”`} message="Confira o nome ou limpe a busca.">
        <TextLink label="Limpar busca" onPress={onClearQuery} />
      </EmptyState>
    );
  }

  const { icon, verb } = TRENDS[filter];
  return (
    <EmptyState
      icon={icon}
      refreshControl={refreshControl}
      title={query ? `Nada com “${query}” em ${verb}` : EMPTY_FILTER[filter].title}
      message={EMPTY_FILTER[filter].message}>
      <TextLink label={query ? 'Ver em todos' : 'Ver todos'} onPress={onShowAll} />
    </EmptyState>
  );
}
