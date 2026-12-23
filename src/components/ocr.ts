import { requireOptionalNativeModule } from 'expo';

type TextExtractor = {
  isSupported: boolean;
  extractTextFromImage: (path: string) => Promise<string[]>;
};

type FileSystem = { FileSystemFile: new (uri: string) => { delete: () => void } };

// No Expo Go o módulo não existe: importar o pacote direto quebraria o app.
const extractor = requireOptionalNativeModule<TextExtractor>('ExpoTextExtractor');

export const canReadText = extractor?.isSupported === true;

export async function readText(uri: string): Promise<string[]> {
  if (!extractor) throw new Error('Leitura de texto indisponível');
  return extractor.extractTextFromImage(uri.replace('file://', ''));
}

export function deletePhoto(uri: string): void {
  try {
    const files = requireOptionalNativeModule<FileSystem>('FileSystem');
    if (files) new files.FileSystemFile(uri).delete();
  } catch {
    // A foto fica no cache do app, que o sistema limpa sozinho.
  }
}
