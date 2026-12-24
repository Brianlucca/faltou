import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, View } from 'react-native';

import { DataGate } from '../components/DataGate';
import { PageStep } from '../components/receipt/PageStep';
import { PasteStep } from '../components/receipt/PasteStep';
import { newReview, ReviewStep, type ReviewDraft } from '../components/receipt/ReviewStep';
import { ScanStep } from '../components/receipt/ScanStep';
import { useMonthParam } from '../components/useMonthParam';
import { usePurchaseParam } from '../components/usePurchaseParam';
import type { Receipt } from '../domain/parseReceipt';
import type { Data, MonthKey, Purchase } from '../domain/types';
import { clearPending, loadPending, savePending } from '../storage/pendingReceipt';

type Step =
  | { name: 'scan' }
  | { name: 'page'; url: string }
  | { name: 'paste'; url?: string }
  | { name: 'review'; receipt: Receipt };

export default function ReceiptRoute() {
  return <DataGate>{(data) => <ReceiptTarget data={data} />}</DataGate>;
}

function ReceiptTarget({ data }: { data: Data }) {
  const asked = useMonthParam();
  const purchase = usePurchaseParam(data);
  const { retomar } = useLocalSearchParams<{ retomar?: string }>();
  const resumed = useResumedLink(retomar ? purchase?.id : undefined);
  if (resumed === undefined) return null;
  return <ReceiptFlow data={data} month={purchase?.month ?? asked} purchase={purchase} resumed={resumed} />;
}

function useResumedLink(purchaseId?: string): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(purchaseId ? undefined : null);
  useEffect(() => {
    if (!purchaseId) return;
    loadPending(purchaseId)
      .then(setUrl)
      .catch(() => setUrl(null));
  }, [purchaseId]);
  return url;
}

type FlowProps = { data: Data; month: MonthKey; purchase?: Purchase; resumed: string | null };

function ReceiptFlow({ data, month, purchase, resumed }: FlowProps) {
  const [steps, setSteps] = useState<Step[]>(() =>
    resumed ? [{ name: 'scan' }, { name: 'page', url: resumed }] : [{ name: 'scan' }],
  );
  const [pasted, setPasted] = useState('');
  const [draft, setDraft] = useState<ReviewDraft>({ rows: [], month, purchaseId: null });
  const reviewed = useRef('');
  const nested = steps.length > 1;

  useEffect(() => {
    if (!nested) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSteps((current) => current.slice(0, -1));
      return true;
    });
    return () => subscription.remove();
  }, [nested]);

  const open = (next: Step) => setSteps((current) => [...current, next]);
  const back = () => (nested ? setSteps((current) => current.slice(0, -1)) : router.back());
  const type = () => router.dismissTo(purchase ? `/compra?id=${purchase.id}&adicionar=1` : '/');

  const review = (receipt: Receipt) => {
    const signature = JSON.stringify(receipt);
    if (signature !== reviewed.current) setDraft(newReview(data, receipt, month, purchase));
    reviewed.current = signature;
    open({ name: 'review', receipt });
  };

  const openLink = (url: string) => {
    if (purchase) savePending(purchase.id, url).catch(() => undefined);
    open({ name: 'page', url });
  };
  const finish = async (saved: string) => {
    if (purchase) await clearPending(purchase.id).catch(() => undefined);
    router.dismissTo(`/compra?id=${saved}`);
  };

  const render = (step: Step): ReactNode => {
    switch (step.name) {
      case 'scan':
        return (
          <ScanStep
            onLink={openLink}
            onPaste={() => open({ name: 'paste' })}
            onType={type}
            onClose={back}
          />
        );
      case 'page':
        return (
          <PageStep
            url={step.url}
            kept={!!purchase}
            onReceipt={review}
            onPaste={() => open({ name: 'paste', url: step.url })}
            onType={type}
            onBack={back}
          />
        );
      case 'paste':
        return <PasteStep url={step.url} text={pasted} onText={setPasted} onReceipt={review} onType={type} onBack={back} />;
      case 'review':
        return (
          <ReviewStep
            data={data}
            receipt={step.receipt}
            month={month}
            purchaseId={purchase?.id}
            draft={draft}
            onDraft={setDraft}
            onSaved={finish}
            onBack={back}
          />
        );
    }
  };

  return steps.map((step, index) => {
    const top = index === steps.length - 1;
    if (step.name === 'scan' && !top) return null;
    return (
      <View key={`${index}-${step.name}`} className={top ? 'flex-1' : 'hidden'}>
        {render(step)}
      </View>
    );
  });
}
