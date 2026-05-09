import {
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Popconfirm,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  DollarOutlined,
} from '@ant-design/icons';
import { App } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Category, WorkspaceAccount, WorkspaceBill } from '../types';
import { BILL_PAYMENT_SOURCE_LABELS } from '../types';
import {
  createWorkspaceBill,
  deleteWorkspaceBill,
  fetchBills,
  fetchCategories,
  fetchWorkspaceAccounts,
  payWorkspaceBill,
  updateWorkspaceBill,
} from '../services/financeApi';
import { detachPromise } from '../utils/detachPromise';
import { useAuthStore } from '../store/authStore';

function formatBRL(n: string | number) {
  const v = typeof n === 'number' ? n : Number.parseFloat(n);
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function todayLocalYmd(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad2(n.getMonth() + 1)}-${pad2(n.getDate())}`;
}

function ymdToUtcMs(ymd: string): number {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const ms = ymdToUtcMs(ymd) + deltaDays * 86400000;
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function calendarDaysUntil(fromYmd: string, toYmd: string): number {
  return Math.round(
    (ymdToUtcMs(toYmd) - ymdToUtcMs(fromYmd)) / 86400000,
  );
}

type OpenStatus = 'ok' | 'soon' | 'overdue' | 'due_today';

function openBillStatus(b: WorkspaceBill, today: string): OpenStatus | null {
  if (b.isPaid) return null;
  const due = b.dueDate.slice(0, 10);
  if (due < today) return 'overdue';
  if (due === today) return 'due_today';
  const windowStart = addDaysToYmd(due, -b.alertDaysBefore);
  if (today >= windowStart) return 'soon';
  return 'ok';
}

interface BillFormValues {
  title: string;
  amount: number;
  dueDate: Dayjs;
  alertDaysBefore: number;
  notes?: string;
}

interface PayFormValues {
  paidAt: Dayjs;
  paymentSource: 'CASH' | 'CREDIT_CARD';
  workspaceAccountId?: string;
  createTransaction: boolean;
  categoryId?: string;
}

export function ContasPage() {
  const { message } = App.useApp();
  const role = useAuthStore((s) => s.user?.role);
  const isMaster = role === 'MASTER';

  const [rows, setRows] = useState<WorkspaceBill[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [payingBill, setPayingBill] = useState<WorkspaceBill | null>(null);
  const [form] = Form.useForm<BillFormValues>();
  const [payForm] = Form.useForm<PayFormValues>();

  const paySource = Form.useWatch('paymentSource', payForm);
  const createTx = Form.useWatch('createTransaction', payForm);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'EXPENSE'),
    [categories],
  );

  const today = useMemo(() => todayLocalYmd(), []);

  const loadMeta = useCallback(async () => {
    try {
      const [cats, accs] = await Promise.all([
        fetchCategories(),
        fetchWorkspaceAccounts(),
      ]);
      setCategories(cats);
      setAccounts(accs);
    } catch {
      /* interceptor */
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchBills());
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(load());
    detachPromise(loadMeta());
  }, [load, loadMeta]);

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({
      dueDate: dayjs(),
      alertDaysBefore: 7,
    });
    setEditOpen(true);
  };

  const openEdit = (r: WorkspaceBill) => {
    if (r.isPaid) return;
    setEditingId(r.id);
    form.setFieldsValue({
      title: r.title,
      amount: Number.parseFloat(r.amount),
      dueDate: dayjs(r.dueDate),
      alertDaysBefore: r.alertDaysBefore,
      notes: r.notes ?? undefined,
    });
    setEditOpen(true);
  };

  const onSaveBill = async () => {
    const v = await form.validateFields();
    const dueStr = v.dueDate.format('YYYY-MM-DD');
    if (editingId) {
      await updateWorkspaceBill(editingId, {
        title: v.title.trim(),
        amount: v.amount,
        dueDate: dueStr,
        alertDaysBefore: v.alertDaysBefore,
        notes: v.notes?.trim() || null,
      });
      message.success('Conta atualizada');
    } else {
      await createWorkspaceBill({
        title: v.title.trim(),
        amount: v.amount,
        dueDate: dueStr,
        alertDaysBefore: v.alertDaysBefore,
        notes: v.notes?.trim() || null,
      });
      message.success('Conta cadastrada');
    }
    setEditOpen(false);
    detachPromise(load());
  };

  const openPay = (r: WorkspaceBill) => {
    setPayingBill(r);
    payForm.resetFields();
    payForm.setFieldsValue({
      paidAt: dayjs(),
      paymentSource: 'CASH',
      createTransaction: false,
    });
    setPayOpen(true);
  };

  const onPay = async () => {
    const v = await payForm.validateFields();
    if (!payingBill) return;
    if (v.paymentSource === 'CREDIT_CARD' && !v.workspaceAccountId) {
      message.error('Selecione a conta do cartão de crédito.');
      return;
    }
    if (v.createTransaction && !v.categoryId) {
      message.error('Selecione a categoria da despesa para o lançamento.');
      return;
    }
    await payWorkspaceBill(payingBill.id, {
      paidAt: v.paidAt.format('YYYY-MM-DD'),
      paymentSource: v.paymentSource,
      workspaceAccountId:
        v.paymentSource === 'CREDIT_CARD' ? v.workspaceAccountId : undefined,
      createTransaction: v.createTransaction,
      categoryId: v.createTransaction ? v.categoryId : undefined,
    });
    message.success('Pagamento registrado');
    setPayOpen(false);
    setPayingBill(null);
    detachPromise(load());
  };

  const columns: ColumnsType<WorkspaceBill> = useMemo(() => {
    const base: ColumnsType<WorkspaceBill> = [
    { title: 'Descrição', dataIndex: 'title', key: 'title', width: 200 },
    {
      title: 'Valor',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (t: string) => formatBRL(t),
    },
    {
      title: 'Vencimento',
      dataIndex: 'dueDate',
      key: 'due',
      width: 120,
      render: (d: string) =>
        dayjs(d).isValid() ? dayjs(d).format('DD/MM/YYYY') : d,
    },
    {
      title: 'Situação',
      key: 'sit',
      width: 150,
      render: (_, r) => {
        if (r.isPaid) {
          return <Tag color="green">Paga</Tag>;
        }
        const s = openBillStatus(r, today);
        if (s === 'overdue') return <Tag color="red">Vencida</Tag>;
        if (s === 'due_today') return <Tag color="orange">Vence hoje</Tag>;
        if (s === 'soon') {
          const d = calendarDaysUntil(today, r.dueDate.slice(0, 10));
          return <Tag color="gold">{d === 1 ? 'Amanhã' : `Em ${d} dia(s)`}</Tag>;
        }
        return <Tag>Em dia</Tag>;
      },
    },
    {
      title: 'Pagamento',
      key: 'payinfo',
      width: 220,
      ellipsis: true,
      render: (_, r) => {
        if (!r.isPaid || !r.paidAt) return '—';
        const src = r.paidPaymentSource;
        const line1 = `${dayjs(r.paidAt).format('DD/MM/YYYY')} · ${
          src === 'CASH' || src === 'CREDIT_CARD'
            ? BILL_PAYMENT_SOURCE_LABELS[src]
            : src ?? '—'
        }`;
        const line2 = r.linkedTransactionId ? (
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            Lançamento no extrato
          </Typography.Text>
        ) : null;
        return (
          <Space direction="vertical" size={0}>
            <span>{line1}</span>
            {line2}
          </Space>
        );
      },
    },
  ];

    if (isMaster) {
      base.push({
      title: 'Ações',
      key: 'act',
      width: 160,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          {!r.isPaid && (
            <>
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                onClick={() => openEdit(r)}
              />
              <Popconfirm
                title="Excluir esta conta?"
                onConfirm={() =>
                  detachPromise(
                    (async () => {
                      await deleteWorkspaceBill(r.id);
                      message.success('Removido');
                      await load();
                    })(),
                  )
                }
              >
                <Button
                  type="link"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                />
              </Popconfirm>
            </>
          )}
          {!r.isPaid && (
            <Button
              type="primary"
              size="small"
              icon={<DollarOutlined />}
              onClick={() => openPay(r)}
            >
              Pagar
            </Button>
          )}
        </Space>
      ),
    });
    } else {
      base.push({
      title: 'Ações',
      key: 'act',
      width: 100,
      fixed: 'right',
      render: (_, r) =>
        !r.isPaid ? (
          <Button
            type="primary"
            size="small"
            icon={<DollarOutlined />}
            onClick={() => openPay(r)}
          >
            Pagar
          </Button>
        ) : null,
    });
    }

    return base;
  }, [isMaster, today, message, load]);

  return (
    <div>
      <Space
        style={{
          width: '100%',
          justifyContent: 'space-between',
          marginBottom: 16,
          flexWrap: 'wrap',
        }}
      >
        <Typography.Title level={4} style={{ margin: 0 }}>
          Contas a pagar
        </Typography.Title>
        {isMaster && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Nova conta
          </Button>
        )}
      </Space>
      <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
        Cadastre valores e vencimentos; o sistema alerta no ícone de carteira
        no topo quando a conta está próxima do vencimento, no dia ou atrasada.
        Ao pagar, você pode gerar um lançamento de despesa no extrato.
      </Typography.Paragraph>
      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'Nenhuma conta cadastrada.' }}
        />
      </Card>

      <Modal
        open={editOpen}
        title={editingId ? 'Editar conta' : 'Nova conta'}
        onCancel={() => setEditOpen(false)}
        onOk={() => void onSaveBill()}
        destroyOnClose
        width={560}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="title"
            label="Descrição"
            rules={[{ required: true, message: 'Informe a descrição' }]}
          >
            <Input placeholder="Ex.: Energia elétrica" />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="amount"
                label="Valor"
                rules={[{ required: true, message: 'Informe o valor' }]}
              >
                <InputNumber
                  min={0.01}
                  step={0.01}
                  precision={2}
                  style={{ width: '100%' }}
                  addonAfter="R$"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="dueDate"
                label="Data de vencimento"
                rules={[{ required: true, message: 'Informe o vencimento' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="alertDaysBefore"
            label="Começar a alertar (dias antes do vencimento)"
            extra="No dia do vencimento e após ele também serão alertados."
            rules={[{ required: true, message: 'Informe os dias' }]}
          >
            <InputNumber min={0} max={365} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="Observações (opcional)">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={payOpen}
        title={payingBill ? `Registrar pagamento — ${payingBill.title}` : 'Pagamento'}
        onCancel={() => {
          setPayOpen(false);
          setPayingBill(null);
        }}
        onOk={() => void onPay()}
        destroyOnClose
        width={560}
        okText="Confirmar pagamento"
      >
        {payingBill && (
          <Typography.Paragraph>
            Valor: <strong>{formatBRL(payingBill.amount)}</strong> · Vencimento:{' '}
            {dayjs(payingBill.dueDate).format('DD/MM/YYYY')}
          </Typography.Paragraph>
        )}
        <Form form={payForm} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item
            name="paidAt"
            label="Data do pagamento"
            rules={[{ required: true, message: 'Informe a data' }]}
          >
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="paymentSource"
            label="Forma de pagamento"
            rules={[{ required: true }]}
          >
            <Radio.Group>
              <Radio value="CASH">{BILL_PAYMENT_SOURCE_LABELS.CASH}</Radio>
              <Radio value="CREDIT_CARD">
                {BILL_PAYMENT_SOURCE_LABELS.CREDIT_CARD}
              </Radio>
            </Radio.Group>
          </Form.Item>
          {paySource === 'CREDIT_CARD' && (
            <Form.Item
              name="workspaceAccountId"
              label="Conta do cartão"
              rules={[
                { required: true, message: 'Selecione a conta cadastrada' },
              ]}
            >
              <Select
                allowClear={false}
                placeholder="Conta vinculada ao cartão"
                options={accounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                }))}
              />
            </Form.Item>
          )}

          <Form.Item name="createTransaction" valuePropName="checked">
            <Checkbox>
              Registrar também como lançamento (despesa) em Lançamentos
            </Checkbox>
          </Form.Item>

          {createTx && (
            <Form.Item
              name="categoryId"
              label="Categoria da despesa"
              rules={[
                { required: true, message: 'Escolha uma categoria de despesa' },
              ]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Categoria para o extrato"
                options={expenseCategories.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}
