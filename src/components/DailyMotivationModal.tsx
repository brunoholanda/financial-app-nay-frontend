import { Button, Modal, Typography } from 'antd';
import { ReadOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { pickPhraseForLocalDate } from '../data/motivationPhrases';
import { useAuthStore } from '../store/authStore';

const STORAGE_KEY = 'financeiro.dailyMotivation.lastShownYmd';
const SKIP_KEY = 'financeiro.dailyMotivation.skip';

function localCalendarYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shouldOpenForToday(): boolean {
  try {
    if (localStorage.getItem(SKIP_KEY) === '1') return false;
    return localStorage.getItem(STORAGE_KEY) !== localCalendarYmd();
  } catch {
    return false;
  }
}

function rememberShownToday(): void {
  try {
    localStorage.setItem(STORAGE_KEY, localCalendarYmd());
  } catch {
    /* private mode / storage full */
  }
}

function rememberSkipForever(): void {
  try {
    localStorage.setItem(SKIP_KEY, '1');
    rememberShownToday();
  } catch {
    /* ignore */
  }
}

/**
 * Abre no máximo uma vez por dia, depois que o MASTER já escolheu o espaço.
 */
export function DailyMotivationModal() {
  const user = useAuthStore((s) => s.user);
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const workspaceReady =
    user?.role === 'USER' ||
    (user?.role === 'MASTER' && Boolean(activeWorkspaceId));

  const [open, setOpen] = useState(false);
  const todayYmd = useMemo(() => localCalendarYmd(), []);
  const phrase = useMemo(() => pickPhraseForLocalDate(todayYmd), [todayYmd]);

  useEffect(() => {
    if (!workspaceReady || !shouldOpenForToday()) return;
    const t = window.setTimeout(() => setOpen(true), 800);
    return () => window.clearTimeout(t);
  }, [workspaceReady]);

  const finish = useCallback(() => {
    rememberShownToday();
    setOpen(false);
  }, []);

  const skipForever = useCallback(() => {
    rememberSkipForever();
    setOpen(false);
  }, []);

  if (!open) return null;

  return (
    <Modal
      title={
        <span>
          <ReadOutlined style={{ marginRight: 8 }} />
          Mensagem do dia
        </span>
      }
      open
      onCancel={finish}
      footer={
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <Button type="link" onClick={skipForever} style={{ paddingInline: 0 }}>
            Não mostrar mais
          </Button>
          <Button type="primary" onClick={finish}>
            Continuar
          </Button>
        </div>
      }
      closable
      maskClosable
      centered
    >
      <Typography.Paragraph
        style={{
          marginBottom: 0,
          fontSize: 16,
          lineHeight: 1.65,
          textAlign: 'center',
        }}
      >
        {phrase}
      </Typography.Paragraph>
      <Typography.Text
        type="secondary"
        style={{
          display: 'block',
          marginTop: 16,
          fontSize: 12,
          textAlign: 'center',
        }}
      >
        Uma nova mensagem aparece a cada novo dia ao abrir o sistema.
      </Typography.Text>
    </Modal>
  );
}
