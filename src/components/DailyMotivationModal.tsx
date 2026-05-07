import { Button, Modal, Typography } from 'antd';
import { ReadOutlined } from '@ant-design/icons';
import { useCallback, useMemo, useState } from 'react';
import { pickPhraseForLocalDate } from '../data/motivationPhrases';

const STORAGE_KEY = 'financeiro.dailyMotivation.lastShownYmd';

function localCalendarYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shouldOpenForToday(): boolean {
  try {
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

/**
 * Abre no máximo uma vez por dia (data local), após o login, enquanto o usuário usa o painel.
 */
export function DailyMotivationModal() {
  const [open, setOpen] = useState(shouldOpenForToday);
  const todayYmd = useMemo(() => localCalendarYmd(), []);
  const phrase = useMemo(() => pickPhraseForLocalDate(todayYmd), [todayYmd]);

  const finish = useCallback(() => {
    rememberShownToday();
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
        <Button type="primary" size="large" block onClick={finish}>
          Continuar
        </Button>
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
      <Typography.Text type="secondary" style={{ display: 'block', marginTop: 16, fontSize: 12 }}>
        Uma nova mensagem aparece a cada novo dia ao abrir o sistema.
      </Typography.Text>
    </Modal>
  );
}
