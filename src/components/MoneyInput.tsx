import { InputNumber, type InputNumberProps } from 'antd';

type MoneyInputProps = Omit<InputNumberProps, 'addonBefore' | 'addonAfter'> & {
  /** Prefixo "R$" à esquerda (padrão) ou sufixo à direita. */
  placement?: 'before' | 'after';
};

/**
 * Campo monetário padronizado (R$ + 2 casas).
 */
export function MoneyInput({
  placement = 'before',
  style,
  min = 0,
  step = 0.01,
  precision = 2,
  ...rest
}: MoneyInputProps) {
  const addon =
    placement === 'before'
      ? { addonBefore: 'R$' as const }
      : { addonAfter: 'R$' as const };

  return (
    <InputNumber
      {...addon}
      min={min}
      step={step}
      precision={precision}
      style={{ width: '100%', ...style }}
      {...rest}
    />
  );
}
