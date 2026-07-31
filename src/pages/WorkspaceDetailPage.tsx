import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Spin,
  Table,
  Tag,
  Typography,
  Space,
} from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createWorkspaceAccount,
  deleteWorkspaceAccount,
  fetchWorkspace,
  updateWorkspace,
  updateWorkspaceAccount,
} from '../services/financeApi';
import type { Workspace, Category, WorkspaceAccount } from '../types';
import { App } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { BRASIL_BANK_SELECT_OPTIONS } from '../data/brasilBanksCompe';
import { detachPromise } from '../utils/detachPromise';
import { compareText } from '../utils/tableSort';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MobileCardList } from '../components/MobileCardList';
import { useIsMobile } from '../hooks/useIsMobile';
import { CheckCircleOutlined } from '@ant-design/icons';

interface BankingFormVals {
  name: string;
  businessType: string;
  pixKeyPrimary?: string;
  pixKeySecondary?: string;
  bankingHolderName?: string;
  bankingDocument?: string;
  bankingNotes?: string;
}

interface AccountFormVals {
  name: string;
  bankName?: string;
  branch?: string;
  accountNumber?: string;
  pixKeyPrimary?: string;
  pixKeySecondary?: string;
}

function trimOrUndefined(s: string | undefined) {
  const t = s?.trim();
  return t ? t : undefined;
}

export function WorkspaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const master = user?.role === 'MASTER';
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const setWs = useAuthStore((s) => s.setActiveWorkspace);
  const [data, setData] = useState<
    (Workspace & { categories?: Category[] }) | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [bankingSaving, setBankingSaving] = useState(false);
  const [bankForm] = Form.useForm<BankingFormVals>();
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [accEditing, setAccEditing] = useState<WorkspaceAccount | null>(null);
  const [accForm] = Form.useForm<AccountFormVals>();
  const [accSaving, setAccSaving] = useState(false);

  const bankSelectOptions = useMemo(() => {
    const legacy = accEditing?.bankName?.trim();
    if (
      legacy &&
      !BRASIL_BANK_SELECT_OPTIONS.some((o) => o.value === legacy)
    ) {
      return [{ value: legacy, label: legacy }, ...BRASIL_BANK_SELECT_OPTIONS];
    }
    return BRASIL_BANK_SELECT_OPTIONS;
  }, [accEditing?.bankName]);

  const reload = useCallback(async () => {
    if (!id) return;
    try {
      const w = await fetchWorkspace(id);
      setData(w);
      bankForm.setFieldsValue({
        name: w.name,
        businessType: w.businessType,
        pixKeyPrimary: w.pixKeyPrimary ?? undefined,
        pixKeySecondary: w.pixKeySecondary ?? undefined,
        bankingHolderName: w.bankingHolderName ?? undefined,
        bankingDocument: w.bankingDocument ?? undefined,
        bankingNotes: w.bankingNotes ?? undefined,
      });
    } catch {
      /* interceptor */
    }
  }, [id, bankForm]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        await reload();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, reload]);

  if (loading || !data || !id) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin />
      </div>
    );
  }

  const accounts = data.accounts ?? [];
  const isActive = activeWorkspaceId === data.id;
  const workspaceIsActiveForMaster = !!master && isActive;

  const activate = () => {
    setWs(data.id);
    message.success('Espaço ativo selecionado');
    navigate('/dashboard');
  };

  const onSaveBanking = async () => {
    if (!master) return;
    setBankingSaving(true);
    try {
      const v = await bankForm.validateFields();
      await updateWorkspace(data.id, {
        name: v.name.trim(),
        businessType: v.businessType.trim(),
        pixKeyPrimary: trimOrUndefined(v.pixKeyPrimary) ?? null,
        pixKeySecondary: trimOrUndefined(v.pixKeySecondary) ?? null,
        bankingHolderName: trimOrUndefined(v.bankingHolderName) ?? null,
        bankingDocument: trimOrUndefined(v.bankingDocument) ?? null,
        bankingNotes: trimOrUndefined(v.bankingNotes) ?? null,
      });
      message.success('Dados salvos');
      await reload();
    } catch (e) {
      if (axios.isAxiosError(e)) return;
      throw e;
    } finally {
      setBankingSaving(false);
    }
  };

  const openAccCreate = () => {
    if (!workspaceIsActiveForMaster) {
      message.warning(
        'Marque este espaço como ativo (“Usar este espaço”) para cadastrar contas.',
      );
      return;
    }
    setAccEditing(null);
    accForm.resetFields();
    setAccModalOpen(true);
  };

  const openAccEdit = (acc: WorkspaceAccount) => {
    if (!workspaceIsActiveForMaster) {
      message.warning(
        'Marque este espaço como ativo (“Usar este espaço”) para editar contas.',
      );
      return;
    }
    setAccEditing(acc);
    accForm.setFieldsValue({
      name: acc.name,
      bankName: acc.bankName ?? undefined,
      branch: acc.branch ?? undefined,
      accountNumber: acc.accountNumber ?? undefined,
      pixKeyPrimary: acc.pixKeyPrimary ?? undefined,
      pixKeySecondary: acc.pixKeySecondary ?? undefined,
    });
    setAccModalOpen(true);
  };

  const onSubmitAccount = async () => {
    if (!workspaceIsActiveForMaster) return;
    const v = await accForm.validateFields();
    setAccSaving(true);
    try {
      const payload = {
        name: v.name.trim(),
        bankName: trimOrUndefined(v.bankName),
        branch: trimOrUndefined(v.branch),
        accountNumber: trimOrUndefined(v.accountNumber),
        pixKeyPrimary: trimOrUndefined(v.pixKeyPrimary),
        pixKeySecondary: trimOrUndefined(v.pixKeySecondary),
      };
      if (accEditing) {
        await updateWorkspaceAccount(accEditing.id, {
          ...payload,
          bankName: payload.bankName ?? null,
          branch: payload.branch ?? null,
          accountNumber: payload.accountNumber ?? null,
          pixKeyPrimary: payload.pixKeyPrimary ?? null,
          pixKeySecondary: payload.pixKeySecondary ?? null,
        });
        message.success('Conta atualizada');
      } else {
        await createWorkspaceAccount(payload);
        message.success('Conta criada');
      }
      setAccModalOpen(false);
      await reload();
    } catch (e) {
      if (axios.isAxiosError(e)) return;
      throw e;
    } finally {
      setAccSaving(false);
    }
  };

  const onDeleteAccount = async (accId: string) => {
    if (!workspaceIsActiveForMaster) return;
    try {
      await deleteWorkspaceAccount(accId);
      message.success('Conta removida');
      await reload();
    } catch (e) {
      if (axios.isAxiosError(e)) return;
      throw e;
    }
  };

  const accColumns: ColumnsType<WorkspaceAccount> = [
    {
      title: 'Nome',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => compareText(a.name, b.name),
    },
    {
      title: 'Banco',
      dataIndex: 'bankName',
      key: 'bankName',
      sorter: (a, b) => compareText(a.bankName, b.bankName),
      render: (x: string | null) => x ?? '—',
    },
    {
      title: 'Agência',
      dataIndex: 'branch',
      key: 'branch',
      sorter: (a, b) => compareText(a.branch, b.branch),
      render: (x: string | null) => x ?? '—',
    },
    {
      title: 'Conta',
      dataIndex: 'accountNumber',
      key: 'accountNumber',
      sorter: (a, b) => compareText(a.accountNumber, b.accountNumber),
      render: (x: string | null) => x ?? '—',
    },
    {
      title: 'PIX (principal)',
      dataIndex: 'pixKeyPrimary',
      key: 'pixKeyPrimary',
      ellipsis: true,
      sorter: (a, b) => compareText(a.pixKeyPrimary, b.pixKeyPrimary),
      render: (x: string | null) => x ?? '—',
    },
    ...(master && workspaceIsActiveForMaster
      ? [
          {
            title: 'Ações',
            key: 'act',
            width: 160,
            render: (_: unknown, r: WorkspaceAccount) => (
              <Space>
                <Button type="link" size="small" onClick={() => openAccEdit(r)}>
                  Editar
                </Button>
                <Popconfirm
                  title="Excluir esta conta?"
                  description="Só é possível se não houver lançamentos vinculados."
                  onConfirm={() => detachPromise(onDeleteAccount(r.id))}
                >
                  <Button type="link" danger size="small">
                    Excluir
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]
      : []),
  ];

  const emptyAccounts = (
    <AppEmpty
      description={
        master
          ? 'Nenhuma conta. Cadastre ao menos uma ou use “Espécie (Dinheiro)” nos lançamentos.'
          : 'Nenhuma conta cadastrada neste espaço.'
      }
      actionLabel={
        master && workspaceIsActiveForMaster ? 'Nova conta' : undefined
      }
      onAction={
        master && workspaceIsActiveForMaster ? openAccCreate : undefined
      }
    />
  );

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Breadcrumb
        items={[
          { title: <Link to="/workspaces">Espaços</Link> },
          { title: data.name },
        ]}
      />
      <PageHeader
        title={data.name}
        description={`Ramo: ${data.businessType}`}
        extra={
          isActive ? (
            <Tag color="success" icon={<CheckCircleOutlined />}>
              Espaço ativo
            </Tag>
          ) : (
            <Button type="primary" size="large" onClick={activate}>
              Usar este espaço
            </Button>
          )
        }
      />
      <Card>
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="Ramo">{data.businessType}</Descriptions.Item>
          <Descriptions.Item label="Categorias">
            {data.categories?.length ?? 0} cadastradas
          </Descriptions.Item>
        </Descriptions>
        {!isActive && (
          <Button
            type="primary"
            size="large"
            style={{ marginTop: 16 }}
            onClick={activate}
            block
          >
            Usar este espaço
          </Button>
        )}
      </Card>

      {master && (
        <Card title="Dados do espaço e bancários (PIX principal/secundário)">
          {!workspaceIsActiveForMaster && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message={
                <>
                  Para <strong>criar ou editar contas</strong> deste espaço, use
                  o botão acima (<strong>Usar este espaço</strong>) para definir o
                  contexto ativo. Os dados PIX e texto abaixo podem ser salvos à
                  qualquer momento.
                </>
              }
            />
          )}
          <Form form={bankForm} layout="vertical">
            <Form.Item
              name="name"
              label="Nome do espaço"
              rules={[{ required: true }, { min: 2 }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="businessType"
              label="Ramo do negócio"
              rules={[{ required: true }, { min: 2 }]}
            >
              <Input />
            </Form.Item>
            <Typography.Text type="secondary" style={{ display: 'block' }}>
              Chaves PIX e titular opcionais (referência deste espaço). Contas para
              movimentações são cadastradas na tabela abaixo.
            </Typography.Text>
            <Row gutter={16} style={{ marginTop: 8 }}>
              <Col xs={24} md={12}>
                <Form.Item name="pixKeyPrimary" label="Chave PIX principal">
                  <Input placeholder="CPF, e-mail, telefone…" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="pixKeySecondary" label="Chave PIX secundária">
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="bankingHolderName" label="Titular (referência)">
              <Input />
            </Form.Item>
            <Form.Item name="bankingDocument" label="CPF/CNPJ (referência)">
              <Input />
            </Form.Item>
            <Form.Item name="bankingNotes" label="Observações">
              <Input.TextArea rows={2} />
            </Form.Item>
            <Button
              type="primary"
              onClick={() => detachPromise(onSaveBanking())}
              loading={bankingSaving}
            >
              Salvar dados do espaço
            </Button>
          </Form>
        </Card>
      )}

      <Card>
        <PageHeader
          title="Contas (para vincular receitas e despesas)"
          description="Contas bancárias ou caixas usados nos lançamentos deste espaço."
          extra={
            master ? (
              <Button type="primary" onClick={openAccCreate}>
                Nova conta
              </Button>
            ) : null
          }
        />
        {isMobile ? (
          <MobileCardList
            items={accounts}
            pageSize={20}
            rowKey={(r) => r.id}
            empty={emptyAccounts}
            renderItem={(r) => (
              <Card size="small" styles={{ body: { padding: 14 } }}>
                <Typography.Text strong style={{ display: 'block' }}>
                  {r.name}
                </Typography.Text>
                <Typography.Text
                  type="secondary"
                  style={{ fontSize: 13, display: 'block', marginTop: 4 }}
                >
                  {r.bankName ?? 'Sem banco'}
                  {r.branch ? ` · ag. ${r.branch}` : ''}
                  {r.accountNumber ? ` · cc. ${r.accountNumber}` : ''}
                </Typography.Text>
                {r.pixKeyPrimary ? (
                  <Typography.Text
                    type="secondary"
                    style={{
                      fontSize: 12,
                      display: 'block',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    PIX: {r.pixKeyPrimary}
                  </Typography.Text>
                ) : null}
                {master && workspaceIsActiveForMaster ? (
                  <Space size="small" style={{ marginTop: 12 }}>
                    <Button size="small" onClick={() => openAccEdit(r)}>
                      Editar
                    </Button>
                    <Popconfirm
                      title="Excluir esta conta?"
                      description="Só é possível se não houver lançamentos vinculados."
                      onConfirm={() => detachPromise(onDeleteAccount(r.id))}
                    >
                      <Button size="small" danger>
                        Excluir
                      </Button>
                    </Popconfirm>
                  </Space>
                ) : null}
              </Card>
            )}
          />
        ) : (
          <Table<WorkspaceAccount>
            rowKey="id"
            size="middle"
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} item(s)`,
            }}
            dataSource={accounts}
            columns={accColumns}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: emptyAccounts }}
          />
        )}
      </Card>

      <Modal
        open={accModalOpen}
        title={accEditing ? 'Editar conta' : 'Nova conta'}
        onCancel={() => setAccModalOpen(false)}
        onOk={() => onSubmitAccount()}
        confirmLoading={accSaving}
        destroyOnClose
        width={520}
      >
        <Form form={accForm} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item
            name="name"
            label="Nome / apelido da conta"
            rules={[{ required: true }, { min: 2 }]}
          >
            <Input placeholder="Ex.: Corrente PJ, Caixa loja" />
          </Form.Item>
          <Form.Item
            name="bankName"
            label="Banco (código COMPE + nome)"
            extra="Lista composta a partir de cadastro público de instituições; busque pelo número ou pela razão social."
          >
            <Select
              allowClear
              showSearch
              virtual
              placeholder="Ex.: digite 237 ou Bradesco"
              style={{ width: '100%' }}
              optionFilterProp="label"
              options={bankSelectOptions}
              popupMatchSelectWidth={false}
              styles={{ popup: { root: { maxWidth: 520 } } }}
              filterOption={(input, option) =>
                String(option?.label ?? '')
                  .toLowerCase()
                  .includes(input.trim().toLowerCase())
              }
            />
          </Form.Item>
          <Space wrap style={{ width: '100%' }}>
            <Form.Item name="branch" label="Agência" style={{ minWidth: 120 }}>
              <Input />
            </Form.Item>
            <Form.Item
              name="accountNumber"
              label="Número da conta"
              style={{ minWidth: 160, flex: 1 }}
            >
              <Input />
            </Form.Item>
          </Space>
          <Form.Item name="pixKeyPrimary" label="Chave PIX principal">
            <Input />
          </Form.Item>
          <Form.Item name="pixKeySecondary" label="Chave PIX secundária">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}
