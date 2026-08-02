import type { CSSProperties } from 'react';

export function reminderPanelStyle(
  card: string,
  border: string,
): CSSProperties {
  return {
    background: card,
    borderRadius: 8,
    border: `1px solid ${border}`,
  };
}

export const reminderItemStyle: CSSProperties = {
  padding: '12px 16px',
  cursor: 'pointer',
  minHeight: 56,
  alignItems: 'flex-start',
};

export function reminderListWrapStyle(border: string): CSSProperties {
  return {
    borderBottom: `1px solid ${border}`,
  };
}
