import { Button, Result, Spin, Typography } from 'antd';
import { CameraOutlined } from '@ant-design/icons';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  fetchBillReceiptSession,
  uploadBillReceiptViaSession,
} from '../services/financeApi';
import {
  compressReceiptImage,
  formatBytes,
} from '../utils/compressReceiptImage';

/**
 * Página pública (sem login) aberta pelo QR no celular.
 * Abre a câmera, comprime a imagem e envia à sessão do comprovante.
 */
export function BillReceiptCameraPage() {
  const { token = '' } = useParams<{ token: string }>();
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [billTitle, setBillTitle] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [uploadedSize, setUploadedSize] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setError('Link inválido.');
        setLoading(false);
        return;
      }
      try {
        const st = await fetchBillReceiptSession(token);
        if (cancelled) return;
        if (st.status === 'expired') {
          setError('Este link expirou. Gere um novo QR no computador.');
        } else if (st.status === 'consumed') {
          setError('Este link já foi utilizado.');
        } else if (st.status === 'ready') {
          setDone(true);
        } else {
          setBillTitle(st.billTitle);
        }
      } catch {
        if (!cancelled) setError('Sessão não encontrada ou inválida.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const onPick = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      // Mesmo pipeline do desktop: redimensiona + JPEG leve antes do R2.
      const compressed = await compressReceiptImage(file, 'comprovante.jpg');
      await uploadBillReceiptViaSession(token, compressed.file);
      setUploadedSize(formatBytes(compressed.sizeBytes));
      setDone(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Falha ao enviar o comprovante.',
      );
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (done) {
    return (
      <Result
        status="success"
        title="Comprovante enviado"
        subTitle={
          uploadedSize
            ? `Imagem comprimida (${uploadedSize}). Pode voltar ao computador e confirmar o pagamento.`
            : 'Pode voltar ao computador e confirmar o pagamento.'
        }
      />
    );
  }

  if (error && !billTitle) {
    return <Result status="error" title="Não foi possível abrir" subTitle={error} />;
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        background: 'linear-gradient(160deg, #f7f4ef 0%, #e8eef5 100%)',
      }}
    >
      <Typography.Title level={3} style={{ margin: 0, textAlign: 'center' }}>
        Foto do comprovante
      </Typography.Title>
      {billTitle ? (
        <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
          Conta: {billTitle}
        </Typography.Text>
      ) : null}
      <Typography.Paragraph style={{ textAlign: 'center', maxWidth: 360 }}>
        Tire uma foto nítida do comprovante. Neste aparelho a imagem é
        redimensionada e comprimida (meta abaixo de ~350 KB) antes de subir
        para o servidor.
      </Typography.Paragraph>
      {error ? (
        <Typography.Text type="danger">{error}</Typography.Text>
      ) : null}
      <Button
        type="primary"
        size="large"
        icon={<CameraOutlined />}
        loading={uploading}
        onClick={() => inputRef.current?.click()}
        style={{ minWidth: 220 }}
      >
        Abrir câmera
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void onPick(f);
        }}
      />
    </div>
  );
}
