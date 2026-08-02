import { Drawer, Dropdown, Grid } from 'antd';
import type { ReactNode } from 'react';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  trigger: ReactNode;
  /** Conteúdo do painel (lista / empty). */
  children: ReactNode;
  /** Rodapé opcional (ex.: botão ver todos). */
  footer?: ReactNode;
};

/**
 * Desktop: Dropdown. Mobile: Drawer inferior (bottom sheet) — melhor toque e leitura.
 */
export function AlertsPanelShell({
  open,
  onOpenChange,
  title,
  trigger,
  children,
  footer,
}: Props) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  if (isMobile) {
    return (
      <>
        <span
          role="button"
          tabIndex={0}
          aria-label={title}
          onClick={() => onOpenChange(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenChange(true);
            }
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 44,
            minHeight: 44,
            cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          {trigger}
        </span>
        <Drawer
          title={title}
          placement="bottom"
          open={open}
          onClose={() => onOpenChange(false)}
          height="min(88dvh, 620px)"
          destroyOnClose={false}
          styles={{
            body: {
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            },
            header: {
              padding: '12px 16px',
            },
          }}
        >
          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflow: 'auto',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {children}
          </div>
          {footer ? (
            <div
              style={{
                flexShrink: 0,
                padding: '10px 12px calc(10px + env(safe-area-inset-bottom, 0px))',
                borderTop: '1px solid var(--ant-color-border-secondary, #f0f0f0)',
              }}
            >
              {footer}
            </div>
          ) : null}
        </Drawer>
      </>
    );
  }

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      open={open}
      onOpenChange={onOpenChange}
      popupRender={() => <>{children}</>}
    >
      <span
        role="button"
        tabIndex={0}
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenChange(!open);
          }
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 36,
          minHeight: 36,
          cursor: 'pointer',
          padding: '0 4px',
        }}
      >
        {trigger}
      </span>
    </Dropdown>
  );
}
