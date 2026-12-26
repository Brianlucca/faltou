import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { cheaperInLastMonth, openedProduct, priceProducts, unpricedProducts, type ProductPrices } from '@/domain/prices';
import { latestByName, otherRows, sameChoices, suggestPairs } from '@/domain/similar';
import type { Data } from '@/domain/types';
import { filterProducts, type Filter } from '@/features/prices/filterProducts';
import { HistorySheet } from '@/features/prices/HistorySheet';
import { NoResults } from '@/features/prices/NoResults';
import { PRICES_HELP } from '@/features/prices/pricesHelp';
import { ProductRow } from '@/features/prices/ProductRow';
import { SameProductBanner } from '@/features/sameProduct/SameProductBanner';
import { SameProductSheet } from '@/features/sameProduct/SameProductSheet';
import { useRefresh } from '@/shared/hooks/useRefresh';
import { DataGate } from '@/shared/ui/DataGate';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field } from '@/shared/ui/Field';
import { Header } from '@/shared/ui/Header';
import { HelpButton } from '@/shared/ui/HelpButton';
import { IconButton } from '@/shared/ui/IconButton';
import { Screen } from '@/shared/ui/Screen';
import { Segmented } from '@/shared/ui/Segmented';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'up', label: 'Subiu' },
  { value: 'down', label: 'Baixou' },
];

export default function PricesRoute() {
  return <DataGate>{(data) => <PricesScreen data={data} />}</DataGate>;
}

function PricesScreen({ data }: { data: Data }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [opened, setOpened] = useState<ProductPrices>();
  const [asking, setAsking] = useState(false);
  const refresh = useRefresh();
  const products = priceProducts(data);
  const listed = [...products, ...unpricedProducts(data, products)];
  const shown = filterProducts(listed, query, filter);
  const open = opened && openedProduct(listed, opened);
  const suggestions = useMemo(() => suggestPairs(data), [data]);
  const choicesFor = useMemo(() => sameChoices(data), [data]);
  const known = useMemo(() => latestByName(data), [data]);
  const browsing = !query.trim() && filter === 'all';
  const singleMonth = new Set(products.flatMap(({ points }) => points.map((point) => point.month))).size === 1;
  const header = (
    <Header
      title="Preços"
      subtitle="Do que você já comprou"
      onBack={() => router.back()}
      right={<HelpButton title="Entenda os preços" topics={PRICES_HELP} />}
    />
  );

  return (
    <Screen header={header}>
      {listed.length === 0 ? (
        <EmptyState
          icon="tag"
          refreshControl={refresh}
          title="Nenhum preço ainda"
          message="Anote o valor dos itens na compra. Eles aparecem aqui."
        />
      ) : (
        <>
          <View className="gap-2.5 px-4 pb-2">
            <Field
              compact
              label="Buscar produto"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="search"
              trailing={query ? <IconButton name="x" label="Limpar busca" onPress={() => setQuery('')} /> : undefined}
            />
            <Segmented options={FILTERS} value={filter} onChange={setFilter} />
          </View>
          {shown.length === 0 ? (
            <NoResults
              query={query.trim()}
              filter={filter}
              foundInAll={filterProducts(listed, query, 'all').length > 0}
              refreshControl={refresh}
              onClearQuery={() => setQuery('')}
              onShowAll={() => setFilter('all')}
            />
          ) : (
            <FlatList
              data={shown}
              keyExtractor={(product) => product.key}
              keyboardShouldPersistTaps="handled"
              refreshControl={refresh}
              contentContainerClassName="px-4 pb-2"
              ListHeaderComponent={
                <>
                  {browsing && <SameProductBanner count={suggestions.length} onPress={() => setAsking(true)} />}
                  {singleMonth && (
                    <Text className="py-2 text-caption text-muted">Com preços de dois meses eu mostro o que subiu e baixou.</Text>
                  )}
                </>
              }
              renderItem={({ item }) => <ProductRow product={item} onPress={() => setOpened(item)} />}
            />
          )}
        </>
      )}
      {open && (
        <HistorySheet
          product={open}
          cheaper={cheaperInLastMonth(data, open)}
          known={known}
          choices={[
            ...choicesFor(
              open.names[0]!.key,
              open.points.length ? { unit: open.unit, size: open.variant.split('|')[1] ?? '' } : undefined,
            ),
            ...otherRows(products, open),
          ]}
          onClose={() => setOpened(undefined)}
        />
      )}
      {asking && <SameProductSheet suggestions={suggestions} onClose={() => setAsking(false)} />}
    </Screen>
  );
}
