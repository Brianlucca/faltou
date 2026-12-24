import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

import { checkNavigation, describeLoadError } from '@/domain/pageRules';
import { parseQr } from '@/domain/parseQr';
import type { Receipt } from '@/domain/parseReceipt';
import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { openOutside } from '@/services/openOutside';
import { Header } from '@/shared/ui/Header';
import { Screen } from '@/shared/ui/Screen';
import { useColors } from '@/shared/theme/theme';
import { readReceipt } from './readReceipt';

const READ_PAGE = 'window.ReactNativeWebView.postMessage(document.body.innerText); true;';

type Props = {
  url: string;
  kept: boolean;
  onReceipt: (receipt: Receipt) => void;
  onPaste: () => void;
  onType: () => void;
  onBack: () => void;
};

export function PageStep({ url, kept, onReceipt, onPaste, onType, onBack }: Props) {
  const web = useRef<WebView<object>>(null);
  const [notFound, setNotFound] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [address, setAddress] = useState(url);
  const tried = useRef(new Set([url]));
  const [attempt, setAttempt] = useState(0);
  const colors = useColors();

  const read = ({ nativeEvent }: WebViewMessageEvent) => {
    if (!parseQr(nativeEvent.url)) return setNotFound(true);
    const receipt = readReceipt(nativeEvent.data);
    setNotFound(!receipt.items.length);
    if (!receipt.items.length) return;
    onReceipt(receipt);
  };

  const allow = ({ url: next, isTopFrame }: { url: string; isTopFrame?: boolean }) => {
    const result = checkNavigation(next, tried.current, isTopFrame);
    if (result.allow) return true;
    if (result.upgradeTo) {
      tried.current.add(result.upgradeTo);
      setAddress(result.upgradeTo);
    } else {
      setWarning(result.reason);
    }
    return false;
  };

  const retry = () => {
    setFailure(null);
    setWarning(null);
    setAddress(url);
    tried.current = new Set([url]);
    setAttempt((current) => current + 1);
  };

  return (
    <Screen
      solidFooter
      header={<Header title="Página da SEFAZ" subtitle="aberta dentro do app" onBack={onBack} />}
      footer={
        <>
          {warning && !failure && <AlertBox title="Parte da página não abriu" message={warning} />}
          {failure ? (
            <>
              <AlertBox title="A página da SEFAZ não abriu" message={kept ? `${failure} Guardei o link do cupom.` : failure} />
              <Button label="Tentar de novo" onPress={retry} />
              <Button label="Abrir no navegador" variant="ghost" onPress={() => openOutside(url)} />
            </>
          ) : (
            <>
              {notFound ? (
                <AlertBox title="Não achei itens nesta página" message="Termine a verificação e espere a lista aparecer. Se não der, cole o texto ou digite." />
              ) : (
                <Text className="text-center text-caption text-muted">Quando a lista de produtos aparecer, toque em importar.</Text>
              )}
              <Button label={notFound ? 'Tentar importar de novo' : 'Importar itens'} icon="check" onPress={() => web.current?.injectJavaScript(READ_PAGE)} />
            </>
          )}
          <View className="flex-row gap-2.5">
            <Button label="Colar texto" icon="clipboard" variant="ghost" className="flex-1" onPress={onPaste} />
            <Button label="Digitar" icon="plus" variant="ghost" className="flex-1" onPress={onType} />
          </View>
        </>
      }>
      {!failure && (
        <SefazView
          key={attempt}
          handle={web}
          source={{ uri: address }}
          originWhitelist={['*']}
          cacheEnabled={false}
          onShouldStartLoadWithRequest={allow}
          setSupportMultipleWindows={false}
          onMessage={read}
          onError={({ nativeEvent }) => setFailure(describeLoadError(nativeEvent.code, nativeEvent.description))}
          onHttpError={({ nativeEvent }) => setWarning(`O site respondeu com erro ${nativeEvent.statusCode}.`)}
          onLoadSubResourceError={({ nativeEvent }) => setWarning(describeLoadError(nativeEvent.code, nativeEvent.description))}
          startInLoadingState
          renderLoading={() => <ActivityIndicator className="absolute inset-0" size="large" color={colors.primary} />}
        />
      )}
    </Screen>
  );
}

function SefazView({ handle, ...props }: WebViewProps & { handle: RefObject<WebView<object> | null> }) {
  useLayoutEffect(() => {
    const view = handle.current;
    return () => view?.clearCache?.(true);
  }, [handle]);

  return <WebView<object> ref={handle} {...props} />;
}
