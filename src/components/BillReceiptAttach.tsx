import {
  Button,
  Image,
  Modal,
  Space,
  Spin,
  Typography,
  Upload,
  message,
} from 'antd';
import {
  CameraOutlined,
  DesktopOutlined,
  QrcodeOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import {
  createBillReceiptSession,
  fetchBillReceiptSession,
  uploadBillReceipt,
} from '../services/financeApi';
import {
  compressReceiptImage,
  isMobileClient,
  revokeCompressedPreview,
} from '../utils/compressReceiptImage';

type Props = {
  billId: string;
  receiptObjectKey: string | null;
  onReceiptReady: (key: string | null, previewUrl: string | null) => void;
};

export function BillReceiptAttach({
  billId,
  receiptObjectKey,
  onReceiptReady,
}: Props) {
  const mobile = isMobileClient();
  const [busy, setBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<string>('pending');
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      revokeCompressedPreview(previewUrl);
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cleanup on unmount only
  }, []);

  const clearPreview = () => {
    revokeCompressedPreview(previewUrl);
    setPreviewUrl(null);
    onReceiptReady(null, null);
  };

  const processAndUpload = async (file: File) => {
    setBusy(true);
    try {
      const compressed = await compressReceiptImage(file);
      revokeCompressedPreview(previewUrl);
      setPreviewUrl(compressed.previewUrl);
      const result = await uploadBillReceipt(billId, compressed.file);
      onReceiptReady(result.receiptObjectKey, compressed.previewUrl);
      message.success('Comprovante pronto');
    } catch (e) {
      const text =
        e instanceof Error ? e.message : 'Falha ao processar a imagem.';
      message.error(text);
      clearPreview();
    } finally {
      setBusy(false);
    }
  };

  const openQr = async () => {
    setBusy(true);
    try {
      const session = await createBillReceiptSession(billId);
      setQrUrl(session.uploadUrl);
      setQrStatus('pending');
      setQrOpen(true);
      if (pollRef.current) window.clearInterval(pollRef.current);
      pollRef.current = window.setInterval(() => {
        void (async () => {
          try {
            const st = await fetchBillReceiptSession(session.token);
            setQrStatus(st.status);
            if (st.status === 'ready' && st.receiptObjectKey) {
              if (pollRef.current) {
                window.clearInterval(pollRef.current);
                pollRef.current = null;
              }
              onReceiptReady(st.receiptObjectKey, null);
              setPreviewUrl((prev) => {
                revokeCompressedPreview(prev);
                return null;
              });
              message.success('Foto recebida do celular');
              setQrOpen(false);
            }
            if (st.status === 'expired' || st.status === 'consumed') {
              if (pollRef.current) {
                window.clearInterval(pollRef.current);
                pollRef.current = null;
              }
            }
          } catch {
            /* ignore poll errors */
          }
        })();
      }, 2500);
    } catch {
      /* interceptor */
    } finally {
      setBusy(false);
    }
  };

  const closeQr = () => {
    setQrOpen(false);
    if (pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  return (
    <div>
      <Typography.Text strong>Comprovante (opcional)</Typography.Text>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
        Somente imagem. O arquivo é comprimido no aparelho antes do envio.
      </Typography.Paragraph>

      {previewUrl || receiptObjectKey ? (
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          {previewUrl ? (
            <Image
              src={previewUrl}
              alt="Pré-visualização do comprovante"
              style={{ maxHeight: 180, objectFit: 'contain' }}
            />
          ) : (
            <Typography.Text type="success">
              Comprovante anexado (foto do celular).
            </Typography.Text>
          )}
          <Button
            size="small"
            icon={<DeleteOutlined />}
            onClick={clearPreview}
            disabled={busy}
          >
            Remover
          </Button>
        </Space>
      ) : (
        <Spin spinning={busy}>
          {mobile ? (
            <Space wrap>
              <Button
                icon={<CameraOutlined />}
                type="primary"
                onClick={() => cameraInputRef.current?.click()}
              >
                Tirar foto
              </Button>
              <Button onClick={() => galleryInputRef.current?.click()}>
                Galeria
              </Button>
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void processAndUpload(f);
                }}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void processAndUpload(f);
                }}
              />
            </Space>
          ) : (
            <Space wrap>
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={(file) => {
                  void processAndUpload(file);
                  return false;
                }}
              >
                <Button icon={<DesktopOutlined />}>Anexar do computador</Button>
              </Upload>
              <Button icon={<QrcodeOutlined />} onClick={() => void openQr()}>
                Tirar foto no celular
              </Button>
            </Space>
          )}
        </Spin>
      )}

      <Modal
        open={qrOpen}
        title="Foto pelo celular"
        onCancel={closeQr}
        footer={[
          <Button key="close" onClick={closeQr}>
            Fechar
          </Button>,
        ]}
        destroyOnClose
      >
        <Typography.Paragraph>
          Escaneie o QR Code com o celular. A câmera abre para fotografar o
          comprovante. Esta página atualiza sozinha quando a foto chegar.
        </Typography.Paragraph>
        {qrUrl ? (
          <div style={{ textAlign: 'center', margin: '16px 0' }}>
            <QRCodeSVG value={qrUrl} size={200} />
            <Typography.Paragraph
              copyable
              type="secondary"
              style={{ marginTop: 12, fontSize: 12, wordBreak: 'break-all' }}
            >
              {qrUrl}
            </Typography.Paragraph>
          </div>
        ) : null}
        <Typography.Text type="secondary">
          Status:{' '}
          {qrStatus === 'pending'
            ? 'Aguardando foto…'
            : qrStatus === 'ready'
              ? 'Recebido'
              : qrStatus === 'expired'
                ? 'Expirado — abra de novo'
                : qrStatus}
        </Typography.Text>
      </Modal>
    </div>
  );
}
