import { formatCents } from '../domain/money';
import { Field } from './Field';

const MAX_DIGITS = 9;

type Props = {
  label: string;
  cents: number | null;
  onChange: (cents: number | null) => void;
  autoFocus?: boolean;
  className?: string;
  placeholder?: string;
};

export function MoneyField({ cents, onChange, placeholder = 'sem preço', ...field }: Props) {
  const change = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(-MAX_DIGITS);
    onChange(/[1-9]/.test(digits) ? Number(digits) : null);
  };

  const value = cents === null ? '' : formatCents(cents);

  return (
    <Field
      {...field}
      value={value}
      selection={{ start: value.length, end: value.length }}
      onChangeText={change}
      keyboardType="number-pad"
      placeholder={placeholder}
      caretHidden
    />
  );
}
