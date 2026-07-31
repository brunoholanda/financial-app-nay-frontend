import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Line } from '@ant-design/charts';
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAuthStore } from '../store/authStore';
import type {
  Investment,
  InvestmentCashflowRow,
  WorkspaceAccount,
  YieldDailyPoint,
  YieldHistoryRow,
} from '../types';
import {
  createInvestmentCashflow,
  createYieldHistoryPoint,
  deleteInvestment,
  fetchInvestment,
  fetchInvestmentYieldDaily,
  fetchWorkspaceAccounts,
  updateInvestment,
} from '../services/financeApi';
import {
  INVESTMENT_CATEGORY_OPTIONS,
  INVESTMENT_INSTRUMENT_OPTIONS,
  INVESTMENT_LIQUIDITY_OPTIONS,
  INVESTMENT_YIELD_TYPE_OPTIONS,
  categoryLabel,
  instrumentLabel,
  liquidityLabel,
  yieldTypeLabel,
} from '../data/investmentTaxonomy';
import { detachPromise } from '../utils/detachPromise';
import {
  compareDate,
  compareNumber,
  compareText,
} from '../utils/tableSort';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MoneyInput } from '../components/MoneyInput';
import { useIsMobile } from '../hooks/useIsMobile';

function brl(n: string | number) {
  const v = typeof n === 'number' ? n : Number.parseFloat(String(n));
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function InvestmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const master = useAuthStore((s) => s.user?.role === 'MASTER');
  const { modal, message } = App.useApp();
  const [row, setRow] = useState<Investment | null>(null);
  const [daily, setDaily] = useState<YieldDailyPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>([]);
  const [cfOpen, setCfOpen] = useState<'APORTE' | 'RESGATE' | null>(null);
  const [cfForm] = Form.useForm();
  const [yhOpen, setYhOpen] = useState(false);
  const [yhForm] = Form.useForm();
  const [editOpen, setEditOpen] = useState(false);
  const [editForm] = Form.useForm();

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [inv, series, ac] = await Promise.all([
        fetchInvestment(id),
        fetchInvestmentYieldDaily(id),
        fetchWorkspaceAccounts(),
      ]);
      setRow(inv);
      setDaily(series ?? []);
      setAccounts(ac);
    } catch {
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

  const txs = row?.transactions ?? [];
  const yh = row?.yieldHistory ?? [];

  const cfColumns: ColumnsType<InvestmentCashflowRow> = [
    {
      title: 'Data',
      dataIndex: 'date',
      key: 'date',
      sorter: (a, b) => compareDate(a.date, b.date),
      render: (d: string) => dayjs(d).format('DD/MM/YYYY'),
    },
    {
      title: 'Tipo',
      dataIndex: 'kind',
      key: 'kind',
      sorter: (a, b) => compareText(a.kind, b.kind),
      render: (k: string) =>
        k === 'APORTE' ? (
          <Tag color="green">Aporte</Tag>
        ) : (
          <Tag color="orange">Resgate</Tag>
        ),
    },
    {
      title: 'Valor',
      dataIndex: 'amount',
      key: 'amount',
      sorter: (a, b) => compareNumber(a.amount, b.amount),
      render: (a: string) => brl(a),
    },
  ];

  const yhColumns: ColumnsType<YieldHistoryRow> = [
    {
      title: 'Data',
      dataIndex: 'date',
      key: 'date',
      sorter: (a, b) => compareDate(a.date, b.date),
      render: (d: string) => dayjs(d).format('DD/MM/YYYY'),
    },
    {
      title: 'Valor',
      dataIndex: 'value',
      key: 'value',
      sorter: (a, b) => compareNumber(a.value, b.value),
      render: (x: string) => brl(x),
    },
    {
      title: 'Rendimento diário',
      dataIndex: 'dailyYield',
      key: 'dailyYield',
      sorter: (a, b) => compareNumber(a.dailyYield, b.dailyYield),
      render: (x: string | null) => x ?? '—',
    },
  ];

  const lineData = useMemo(
    () =>
      [...daily].map((p) => ({
        dataLabel: dayjs(p.date).format('DD/MM/YY'),
        valor: Number.parseFloat(p.value),
      })),
    [daily],
  );

  const onCashflowSubmit = async () => {
    if (!id || !cfOpen) return;
    const v = await cfForm.validateFields();
    await createInvestmentCashflow(id, {
      kind: cfOpen,
      amount: Number(v.amount),
      date: (v.date as dayjs.Dayjs).format('YYYY-MM-DD'),
    });
    message.success(
      cfOpen === 'APORTE' ? 'Aporte registrado.' : 'Resgate registrado.',
    );
    setCfOpen(null);
    cfForm.resetFields();
    await load();
  };

  const onYieldSubmit = async () => {
    if (!id) return;
    const v = await yhForm.validateFields();
    await createYieldHistoryPoint(id, {
      date: (v.date as dayjs.Dayjs).format('YYYY-MM-DD'),
      value: Number(v.value),
      dailyYield:
        v.dailyYield != null && v.dailyYield !== ''
          ? Number(v.dailyYield)
          : undefined,
    });
    message.success('Ponto do histórico salvo.');
    setYhOpen(false);
    yhForm.resetFields();
    await load();
  };

  const openEdit = () => {
    if (!row) return;
    editForm.setFieldsValue({
      workspaceAccountId: row.workspaceAccountId,
      name: row.name,
      type: row.instrumentType,
      category: row.category,
      investedAmount: Number.parseFloat(row.investedAmount),
      currentAmount: Number.parseFloat(row.currentAmount),
      yieldType: row.yieldType,
      indexer: row.indexer ?? undefined,
      rate: row.rate != null ? Number.parseFloat(row.rate) : undefined,
      startDate: dayjs(row.startDate),
      endDate: row.endDate ? dayjs(row.endDate) : undefined,
      liquidity: row.liquidityType,
    });
    setEditOpen(true);
  };

  const onEditSubmit = async () => {
    if (!id) return;
    const v = await editForm.validateFields();
    await updateInvestment(id, {
      workspaceAccountId: v.workspaceAccountId,
      name: String(v.name).trim(),
      type: v.type,
      category: v.category,
      investedAmount: Number(v.investedAmount),
      currentAmount: Number(v.currentAmount),
      yieldType: v.yieldType,
      indexer: v.indexer?.trim() ?? null,
      rate: v.rate ?? null,
      startDate: (v.startDate as dayjs.Dayjs).format('YYYY-MM-DD'),
      endDate: v.endDate
        ? (v.endDate as dayjs.Dayjs).format('YYYY-MM-DD')
        : null,
      liquidity: v.liquidity,
    });
    message.success('Investimento atualizado.');
    setEditOpen(false);
    await load();
  };

  const onDelete = () => {
    if (!id || !row) return;
    modal.confirm({
      title: 'Excluir investimento?',
      content: `Remove “${row.name}” e todo o histórico vinculado.`,
      okType: 'danger',
      okText: 'Excluir',
      onOk: async () => {
        try {
          await deleteInvestment(id);
          message.success('Investimento removido.');
          navigate('/investments', { replace: true });
        } catch {
          /* interceptor */
        }
      },
    });
  };

  if (!id) return null;

  const profit =
    row != null
      ? Number.parseFloat(row.currentAmount) -
        Number.parseFloat(row.investedAmount)
      : 0;

  const profitPctLocal =
    row != null && Number.parseFloat(row.investedAmount) > 0
      ? (profit / Number.parseFloat(row.investedAmount)) * 100
      : null;

  return (
    <div style={{ width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <PageHeader
        title={row?.name ?? 'Investimento'}
        description={
          <Link to="/investments">
            <Button type="link" icon={<ArrowLeftOutlined />} style={{ padding: 0 }}>
              Voltar aos investimentos
            </Button>
          </Link>
        }
        extra={
          master && row ? (
            <Space wrap>
              <Button icon={<EditOutlined />} type="primary" onClick={openEdit}>
                Editar
              </Button>
              <Button type="primary" onClick={() => setCfOpen('APORTE')}>
                Aporte
              </Button>
              <Button onClick={() => setCfOpen('RESGATE')}>Resgate</Button>
              <Button danger icon={<DeleteOutlined />} onClick={onDelete}>
                Excluir
              </Button>
            </Space>
          ) : undefined
        }
      />

      {loading && !row && (
        <Typography.Paragraph type="secondary">
          Carregando…
        </Typography.Paragraph>
      )}
      {!loading && !row && (
        <Typography.Paragraph>Investimento não encontrado.</Typography.Paragraph>
      )}

      {row && (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={12} sm={8}>
              <Card size="small">
                <Statistic title="Investido" value={brl(row.investedAmount)} />
              </Card>
            </Col>
            <Col xs={12} sm={8}>
              <Card size="small">
                <Statistic title="Valor atual" value={brl(row.currentAmount)} />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card size="small">
                <Statistic
                  title="Saldo nominal (valor atual − investido)"
                  value={brl(profit)}
                  valueStyle={{ color: profit >= 0 ? '#1a936f' : '#c73e1d' }}
                />
                {profitPctLocal != null && (
                  <Typography.Text type="secondary">
                    {' '}
                    ({profitPctLocal >= 0 ? '+' : ''}
                    {profitPctLocal.toFixed(2)} %)
                  </Typography.Text>
                )}
              </Card>
            </Col>
          </Row>

          <Card
            size="small"
            style={{ marginBottom: 16 }}
            title="Evolução da posição (histórico de valor)"
          >
            {lineData.length > 1 ? (
              <Line
                height={isMobile ? 220 : 280}
                data={lineData}
                xField="dataLabel"
                yField="valor"
              />
            ) : (
              <Typography.Text type="secondary">
                Registre pelo menos dois pontos no histórico de rendimento para
                plotar um gráfico.
              </Typography.Text>
            )}
          </Card>

          <Card size="small" style={{ marginBottom: 16 }}>
            <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
              <Descriptions.Item label="Conta">
                {row.workspaceAccount?.name ?? '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Tipo">
                {instrumentLabel(row.instrumentType)}
              </Descriptions.Item>
              <Descriptions.Item label="Categoria">
                {categoryLabel(row.category)}
              </Descriptions.Item>
              <Descriptions.Item label="Liquidez">
                {liquidityLabel(row.liquidityType)}
              </Descriptions.Item>
              <Descriptions.Item label="Tipo de rentabilidade">
                {yieldTypeLabel(row.yieldType)}
              </Descriptions.Item>
              <Descriptions.Item label="Indexador">
                {row.indexer ?? '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Taxa">{row.rate ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Início">
                {dayjs(row.startDate).format('DD/MM/YYYY')}
              </Descriptions.Item>
              <Descriptions.Item label="Vencimento">
                {row.endDate ? dayjs(row.endDate).format('DD/MM/YYYY') : '—'}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {master && (
            <Space wrap style={{ marginBottom: 12 }}>
              <Button icon={<PlusOutlined />} onClick={() => setYhOpen(true)}>
                Novo ponto no histórico de rendimento
              </Button>
            </Space>
          )}

          <Typography.Title level={5}>Aportes e resgates</Typography.Title>
          <Table
            rowKey="id"
            size="middle"
            columns={cfColumns}
            dataSource={[...txs].sort((a, b) => b.date.localeCompare(a.date))}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} item(s)`,
            }}
            scroll={{ x: 'max-content' }}
            locale={{
              emptyText: (
                <AppEmpty
                  description="Nenhuma movimentação."
                  actionLabel={master ? 'Registrar aporte' : undefined}
                  onAction={master ? () => setCfOpen('APORTE') : undefined}
                />
              ),
            }}
            style={{ marginBottom: 24 }}
          />

          <Typography.Title level={5}>Histórico de rendimento</Typography.Title>
          <Table
            rowKey="id"
            size="middle"
            columns={yhColumns}
            dataSource={[...yh].reverse()}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} item(s)`,
            }}
            scroll={{ x: 'max-content' }}
            locale={{
              emptyText: (
                <AppEmpty
                  description="Sem registros. Adicione datas e valores para acompanhar ganhos."
                  actionLabel={
                    master ? 'Novo ponto no histórico' : undefined
                  }
                  onAction={master ? () => setYhOpen(true) : undefined}
                />
              ),
            }}
          />

          <Modal
            title={
              cfOpen === 'APORTE'
                ? 'Registrar aporte'
                : cfOpen === 'RESGATE'
                  ? 'Registrar resgate'
                  : ''
            }
            open={!!cfOpen}
            onCancel={() => {
              setCfOpen(null);
              cfForm.resetFields();
            }}
            onOk={() => onCashflowSubmit()}
            destroyOnClose
          >
            <Form form={cfForm} layout="vertical">
              <Form.Item
                name="date"
                label="Data"
                rules={[{ required: true }]}
                initialValue={dayjs()}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="amount"
                label="Valor"
                rules={[{ required: true }]}
              >
                <MoneyInput step={1} />
              </Form.Item>
            </Form>
          </Modal>

          <Modal
            title="Novo ponto no histórico"
            open={yhOpen}
            onCancel={() => {
              setYhOpen(false);
              yhForm.resetFields();
            }}
            onOk={() => onYieldSubmit()}
            destroyOnClose
          >
            <Form form={yhForm} layout="vertical">
              <Form.Item
                name="date"
                label="Data"
                rules={[{ required: true }]}
                initialValue={dayjs()}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="value"
                label="Valor da posição nesta data"
                rules={[{ required: true }]}
              >
                <MoneyInput step={100} />
              </Form.Item>
              <Form.Item
                name="dailyYield"
                label="Rendimento do dia (opcional)"
              >
                <InputNumber step={0.0001} style={{ width: '100%' }} />
              </Form.Item>
            </Form>
          </Modal>

          <Modal
            title="Editar investimento"
            open={editOpen}
            onCancel={() => setEditOpen(false)}
            width={660}
            onOk={() => onEditSubmit()}
            destroyOnClose
          >
            <Form form={editForm} layout="vertical">
              <Form.Item
                name="workspaceAccountId"
                label="Conta"
                rules={[{ required: true }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={accounts.map((a) => ({
                    value: a.id,
                    label: a.name,
                  }))}
                />
              </Form.Item>
              <Form.Item name="name" label="Nome" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="type" label="Tipo" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={INVESTMENT_INSTRUMENT_OPTIONS}
                />
              </Form.Item>
              <Form.Item
                name="category"
                label="Categoria"
                rules={[{ required: true }]}
              >
                <Select options={INVESTMENT_CATEGORY_OPTIONS} />
              </Form.Item>
              <Form.Item
                name="investedAmount"
                label="Valor investido"
                rules={[{ required: true }]}
              >
                <MoneyInput />
              </Form.Item>
              <Form.Item
                name="currentAmount"
                label="Valor atual"
                rules={[{ required: true }]}
              >
                <MoneyInput />
              </Form.Item>
              <Form.Item
                name="yieldType"
                label="Tipo de rentabilidade"
                rules={[{ required: true }]}
              >
                <Select options={INVESTMENT_YIELD_TYPE_OPTIONS} />
              </Form.Item>
              <Form.Item name="indexer" label="Indexador">
                <Input />
              </Form.Item>
              <Form.Item name="rate" label="Taxa">
                <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="startDate"
                label="Data de início"
                rules={[{ required: true }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="endDate" label="Vencimento">
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="liquidity"
                label="Liquidez"
                rules={[{ required: true }]}
              >
                <Select options={INVESTMENT_LIQUIDITY_OPTIONS} />
              </Form.Item>
            </Form>
          </Modal>
        </>
      )}
    </div>
  );
}
