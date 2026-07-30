import {
  Breadcrumb,
  Button,
  Card,
  Collapse,
  Form,
  Input,
  Space,
  Typography,
} from 'antd';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { createWorkspace } from '../services/financeApi';
import { App } from 'antd';
import { useAuthStore } from '../store/authStore';
import { PageHeader } from '../components/PageHeader';

export function WorkspaceCreatePage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const setActiveWorkspace = useAuthStore((s) => s.setActiveWorkspace);
  const [loading, setLoading] = useState(false);

  const onFinish = async (v: {
    name: string;
    businessType: string;
    pixKeyPrimary?: string;
    pixKeySecondary?: string;
    bankingHolderName?: string;
    bankingDocument?: string;
    bankingNotes?: string;
  }) => {
    setLoading(true);
    try {
      const trim = (s?: string) => {
        const t = s?.trim();
        return t || undefined;
      };
      const ws = await createWorkspace({
        name: v.name.trim(),
        businessType: v.businessType.trim(),
        pixKeyPrimary: trim(v.pixKeyPrimary),
        pixKeySecondary: trim(v.pixKeySecondary),
        bankingHolderName: trim(v.bankingHolderName),
        bankingDocument: trim(v.bankingDocument),
        bankingNotes: trim(v.bankingNotes),
      });
      setActiveWorkspace(ws.id);
      message.success('Espaço criado e definido como ativo');
      navigate('/dashboard', { replace: true });
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Breadcrumb
        items={[
          { title: <Link to="/workspaces">Espaços</Link> },
          { title: 'Novo' },
        ]}
      />
      <PageHeader
        title="Novo espaço de gestão"
        description="Após criar, o espaço fica ativo e você vai direto ao dashboard."
      />
      <Card style={{ maxWidth: 520 }}>
        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item
            name="name"
            label="Nome"
            rules={[{ required: true }, { min: 2 }]}
          >
            <Input placeholder="Ex.: Loja Centro" />
          </Form.Item>
          <Form.Item
            name="businessType"
            label="Ramo do negócio"
            rules={[{ required: true }, { min: 2 }]}
          >
            <Input placeholder="Ex.: Restaurante, consultoria..." />
          </Form.Item>
          <Collapse
            ghost
            style={{ marginBottom: 16 }}
            items={[
              {
                key: 'bank',
                label: 'Dados bancários do espaço (opcional)',
                children: (
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Typography.Text type="secondary">
                      PIX de referência do espaço. Contas para lançamentos são
                      cadastradas depois na página do espaço.
                    </Typography.Text>
                    <Form.Item name="pixKeyPrimary" label="Chave PIX principal">
                      <Input placeholder="CPF, e-mail, telefone…" />
                    </Form.Item>
                    <Form.Item name="pixKeySecondary" label="Chave PIX secundária">
                      <Input />
                    </Form.Item>
                    <Form.Item name="bankingHolderName" label="Titular (referência)">
                      <Input />
                    </Form.Item>
                    <Form.Item name="bankingDocument" label="CPF/CNPJ (referência)">
                      <Input />
                    </Form.Item>
                    <Form.Item name="bankingNotes" label="Observações">
                      <Input.TextArea rows={2} />
                    </Form.Item>
                  </Space>
                ),
              },
            ]}
          />
          <Button htmlType="submit" type="primary" loading={loading}>
            Salvar
          </Button>
        </Form>
      </Card>
    </Space>
  );
}
