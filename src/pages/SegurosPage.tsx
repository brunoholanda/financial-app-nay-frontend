import {
  Button,
  Card,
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
  Segmented,
  Statistic,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  MinusCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { App } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  InsurancePaymentMode,
  InsuranceType,
  WorkspaceInsurance,
} from '../types';
import {
  INSURANCE_PAYMENT_MODE_LABELS,
  INSURANCE_TYPE_LABELS,
} from '../types';
import {
  createWorkspaceInsurance,
  deleteWorkspaceInsurance,
  fetchInsurances,
  updateWorkspaceInsurance,
} from '../services/financeApi';
import { detachPromise } from '../utils/detachPromise';
import { useAuthStore } from '../store/authStore';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MoneyInput } from '../components/MoneyInput';
import { MobileCardList } from '../components/MobileCardList';
import { useIsMobile } from '../hooks/useIsMobile';
import {
  INSURANCE_SORT_FIELDS,
  compareDate,
  compareNumber,
  compareText,
  onTableSortChange,
  sanitizeListSort,
  sortOrderForColumn,
  type TableSortState,
} from '../utils/tableSort';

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

function calendarDaysUntil(fromYmd: string, endYmd: string): number {
  return Math.round(
    (ymdToUtcMs(endYmd) - ymdToUtcMs(fromYmd)) / 86400000,
  );
}

type RowStatus = 'ok' | 'soon' | 'expired';
type StatusFilter = 'all' | 'alert' | 'ok' | 'expired';

const STATUS_FILTER_OPTIONS = [
  { label: 'Todos', value: 'all' },
  { label: 'Com alerta', value: 'alert' },
  { label: 'Vigentes', value: 'ok' },
  { label: 'Vencidos', value: 'expired' },
];

function rowStatus(
  r: WorkspaceInsurance,
  today: string,
): { status: RowStatus; daysLeft: number } {
  const end = r.validityEnd.slice(0, 10);
  const daysLeft = calendarDaysUntil(today, end);
  if (end < today) return { status: 'expired', daysLeft };
  const windowStart = addDaysToYmd(end, -r.alertDaysBefore);
  if (today >= windowStart) return { status: 'soon', daysLeft };
  return { status: 'ok', daysLeft };
}

function parseStatusFilter(
  alert: string | null,
  status: string | null,
): StatusFilter {
  if (status === 'all' || status === 'alert' || status === 'ok' || status === 'expired') {
    return status;
  }
  if (alert === '1') return 'alert';
  return 'all';
}

interface InsuranceFormValues {
  title: string;
  insuranceType: InsuranceType;
  insurerName?: string;
  policyNumber?: string;
  insuredCapital: number;
  premiumTotal: number;
  paymentMode: InsurancePaymentMode;
  installmentCount?: number;
  installmentValue?: number;
  coverages: { label: string; details?: string }[];
  validityStart: Dayjs;
  validityEnd: Dayjs;
  alertDaysBefore: number;
  notes?: string;
}

const typeOptions = (
  Object.entries(INSURANCE_TYPE_LABELS) as [InsuranceType, string][]
).map(([value, label]) => ({ value, label }));

export function SegurosPage() {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const role = useAuthStore((s) => s.user?.role);
  const isMaster = role === 'MASTER';
  const [searchParams, setSearchParams] = useSearchParams();

  const [rows, setRows] = useState<WorkspaceInsurance[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<TableSortState | undefined>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseStatusFilter(searchParams.get('alert'), searchParams.get('status')),
  );
  const [highlightId, setHighlightId] = useState<string | null>(
    () => searchParams.get('highlight'),
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm<InsuranceFormValues>();

  const paymentMode = Form.useWatch('paymentMode', form);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchInsurances(sanitizeListSort(sort, INSURANCE_SORT_FIELDS)));
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, [sort]);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

  useEffect(() => {
    setStatusFilter(
      parseStatusFilter(searchParams.get('alert'), searchParams.get('status')),
    );
    setHighlightId(searchParams.get('highlight'));
  }, [searchParams]);

  const today = useMemo(() => todayLocalYmd(), []);

  useEffect(() => {
    if (!highlightId) return;
    const t = window.setTimeout(() => {
      document
        .querySelector(`[data-row-key="${highlightId}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
    return () => window.clearTimeout(t);
  }, [highlightId, rows, statusFilter]);

  const summary = useMemo(() => {
    let alert = 0;
    let expired = 0;
    let soon = 0;
    for (const r of rows) {
      const { status } = rowStatus(r, today);
      if (status === 'expired') {
        expired += 1;
        alert += 1;
      } else if (status === 'soon') {
        soon += 1;
        alert += 1;
      }
    }
    return { alert, expired, soon };
  }, [rows, today]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      const { status } = rowStatus(r, today);
      if (statusFilter === 'all') return true;
      if (statusFilter === 'alert') return status === 'soon' || status === 'expired';
      if (statusFilter === 'ok') return status === 'ok';
      if (statusFilter === 'expired') return status === 'expired';
      return true;
    });
  }, [rows, statusFilter, today]);

  const setFilter = (v: StatusFilter) => {
    setStatusFilter(v);
    const next = new URLSearchParams(searchParams);
    if (v === 'alert') {
      next.set('alert', '1');
      next.delete('status');
    } else {
      next.delete('alert');
      if (v === 'all') next.delete('status');
      else next.set('status', v);
    }
    next.delete('highlight');
    setHighlightId(null);
    setSearchParams(next, { replace: true });
  };

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({
      paymentMode: 'SINGLE',
      validityStart: dayjs(),
      validityEnd: dayjs().add(1, 'year'),
      alertDaysBefore: 30,
      coverages: [],
    });
    setModalOpen(true);
  };

  const openEdit = (r: WorkspaceInsurance) => {
    setEditingId(r.id);
    form.setFieldsValue({
      title: r.title,
      insuranceType: r.insuranceType,
      insurerName: r.insurerName ?? undefined,
      policyNumber: r.policyNumber ?? undefined,
      insuredCapital: Number.parseFloat(r.insuredCapital),
      premiumTotal: Number.parseFloat(r.premiumTotal),
      paymentMode: r.paymentMode,
      installmentCount: r.installmentCount ?? undefined,
      installmentValue:
        r.installmentValue != null
          ? Number.parseFloat(r.installmentValue)
          : undefined,
      coverages:
        r.coverages?.length > 0
          ? r.coverages.map((c) => ({
              label: c.label,
              details: c.details ?? undefined,
            }))
          : [],
      validityStart: dayjs(r.validityStart),
      validityEnd: dayjs(r.validityEnd),
      alertDaysBefore: r.alertDaysBefore,
      notes: r.notes ?? undefined,
    });
    setModalOpen(true);
  };

  const onOk = async () => {
    const v = await form.validateFields();
    const startStr = v.validityStart.format('YYYY-MM-DD');
    const endStr = v.validityEnd.format('YYYY-MM-DD');
    if (startStr > endStr) {
      message.error('A data de início deve ser anterior ou igual ao fim.');
      return;
    }

    const coverages = (v.coverages ?? [])
      .map((c) => ({
        label: c.label?.trim() ?? '',
        details: c.details?.trim() ? c.details.trim() : undefined,
      }))
      .filter((c) => c.label.length > 0);

    if (v.paymentMode === 'INSTALLMENTS') {
      const n = v.installmentCount;
      if (n == null || n < 2) {
        message.error('Informe a quantidade de parcelas (mínimo 2).');
        return;
      }
    }

    const payload = {
      title: v.title.trim(),
      insuranceType: v.insuranceType,
      insurerName: v.insurerName?.trim() || null,
      policyNumber: v.policyNumber?.trim() || null,
      insuredCapital: v.insuredCapital,
      premiumTotal: v.premiumTotal,
      paymentMode: v.paymentMode,
      installmentCount:
        v.paymentMode === 'INSTALLMENTS' ? v.installmentCount : undefined,
      installmentValue:
        v.paymentMode === 'INSTALLMENTS' ? v.installmentValue ?? null : null,
      coverages,
      validityStart: startStr,
      validityEnd: endStr,
      alertDaysBefore: v.alertDaysBefore,
      notes: v.notes?.trim() || null,
    };

    if (editingId) {
      await updateWorkspaceInsurance(editingId, payload);
      message.success('Seguro atualizado');
    } else {
      await createWorkspaceInsurance(payload);
      message.success('Seguro cadastrado');
    }
    setModalOpen(false);
    detachPromise(load());
  };

  const insuranceStatusRank = (r: WorkspaceInsurance) => {
    const { status } = rowStatus(r, today);
    if (status === 'expired') return 0;
    if (status === 'soon') return 1;
    return 2;
  };

  const columns: ColumnsType<WorkspaceInsurance> = [
    {
      title: 'Título',
      dataIndex: 'title',
      key: 'title',
      width: 180,
      sorter: (a, b) => compareText(a.title, b.title),
      sortOrder: sortOrderForColumn(sort, 'title'),
    },
    {
      title: 'Tipo',
      dataIndex: 'insuranceType',
      key: 'insuranceType',
      width: 200,
      ellipsis: true,
      sorter: (a, b) =>
        compareText(
          INSURANCE_TYPE_LABELS[a.insuranceType] ?? a.insuranceType,
          INSURANCE_TYPE_LABELS[b.insuranceType] ?? b.insuranceType,
        ),
      sortOrder: sortOrderForColumn(sort, 'insuranceType'),
      render: (t: InsuranceType) => INSURANCE_TYPE_LABELS[t] ?? t,
    },
    {
      title: 'Seguradora',
      dataIndex: 'insurerName',
      key: 'insurerName',
      ellipsis: true,
      sorter: (a, b) => compareText(a.insurerName, b.insurerName),
      sortOrder: sortOrderForColumn(sort, 'insurerName'),
      render: (t: string | null) => t || '—',
    },
    {
      title: 'Prêmio',
      dataIndex: 'premiumTotal',
      key: 'premiumTotal',
      width: 120,
      sorter: (a, b) => compareNumber(a.premiumTotal, b.premiumTotal),
      sortOrder: sortOrderForColumn(sort, 'premiumTotal'),
      render: (t: string, r) => (
        <span>
          {formatBRL(t)}
          <Typography.Text type="secondary" style={{ fontSize: 11, marginLeft: 4 }}>
            {INSURANCE_PAYMENT_MODE_LABELS[r.paymentMode]}
          </Typography.Text>
        </span>
      ),
    },
    {
      title: 'Vigência',
      key: 'validityEnd',
      width: 190,
      sorter: (a, b) =>
        compareDate(a.validityStart, b.validityStart) ||
        compareDate(a.validityEnd, b.validityEnd),
      sortOrder: sortOrderForColumn(sort, 'validityEnd'),
      render: (_, r) => (
        <span>
          {dayjs(r.validityStart).format('DD/MM/YY')} —{' '}
          {dayjs(r.validityEnd).format('DD/MM/YY')}
        </span>
      ),
    },
    {
      title: 'Situação',
      key: 'sit',
      width: 140,
      sorter: (a, b) => insuranceStatusRank(a) - insuranceStatusRank(b),
      sortOrder: sortOrderForColumn(sort, 'sit'),
      render: (_, r) => {
        const { status, daysLeft } = rowStatus(r, today);
        if (status === 'expired') {
          return <Tag color="red">Vencido</Tag>;
        }
        if (status === 'soon') {
          return (
            <Tag color="gold">
              {daysLeft === 0 ? 'Vence hoje' : `${daysLeft} dia(s)`}
            </Tag>
          );
        }
        return <Tag color="green">Em dia</Tag>;
      },
    },
  ];

  if (isMaster) {
    columns.push({
      title: 'Ações',
      key: 'act',
      width: 110,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(r)}
          />
          <Popconfirm
            title="Excluir este seguro?"
            onConfirm={() =>
              detachPromise(
                (async () => {
                  await deleteWorkspaceInsurance(r.id);
                  message.success('Removido');
                  await load();
                })(),
              )
            }
          >
            <Button type="link" danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    });
  }

  const filtersActive = statusFilter !== 'all';

  const emptyList = (
    <AppEmpty
      filtered={filtersActive && rows.length > 0}
      description={
        filtersActive && rows.length > 0
          ? 'Nenhum seguro neste filtro.'
          : 'Nenhum seguro cadastrado.'
      }
      onClearFilters={
        filtersActive && rows.length > 0 ? () => setFilter('all') : undefined
      }
      actionLabel={isMaster ? 'Novo seguro' : undefined}
      onAction={isMaster ? openCreate : undefined}
    />
  );

  const statusTag = (r: WorkspaceInsurance) => {
    const { status, daysLeft } = rowStatus(r, today);
    if (status === 'expired') return <Tag color="red">Vencido</Tag>;
    if (status === 'soon') {
      return (
        <Tag color="gold">
          {daysLeft === 0 ? 'Vence hoje' : `${daysLeft} dia(s)`}
        </Tag>
      );
    }
    return <Tag color="green">Em dia</Tag>;
  };

  const renderInsuranceCard = (r: WorkspaceInsurance) => (
    <Card size="small" styles={{ body: { padding: 14 } }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          alignItems: 'flex-start',
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <Typography.Text strong style={{ display: 'block' }}>
            {r.title}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {INSURANCE_TYPE_LABELS[r.insuranceType] ?? r.insuranceType}
          </Typography.Text>
        </div>
        <span style={{ flexShrink: 0 }}>{statusTag(r)}</span>
      </div>

      <div style={{ marginTop: 10 }}>
        <Typography.Text
          type="secondary"
          style={{ fontSize: 13, display: 'block' }}
        >
          {formatBRL(r.premiumTotal)} ·{' '}
          {INSURANCE_PAYMENT_MODE_LABELS[r.paymentMode]}
        </Typography.Text>
        <Typography.Text
          type="secondary"
          style={{ fontSize: 12, display: 'block' }}
        >
          Vigência {dayjs(r.validityStart).format('DD/MM/YY')} —{' '}
          {dayjs(r.validityEnd).format('DD/MM/YY')}
        </Typography.Text>
        {r.insurerName ? (
          <Typography.Text
            type="secondary"
            style={{ fontSize: 12, display: 'block' }}
          >
            {r.insurerName}
          </Typography.Text>
        ) : null}
      </div>

      {isMaster ? (
        <Space size="small" style={{ marginTop: 12 }}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(r)}
          >
            Editar
          </Button>
          <Popconfirm
            title="Excluir este seguro?"
            onConfirm={() =>
              detachPromise(
                (async () => {
                  await deleteWorkspaceInsurance(r.id);
                  message.success('Removido');
                  await load();
                })(),
              )
            }
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Excluir
            </Button>
          </Popconfirm>
        </Space>
      ) : null}
    </Card>
  );

  return (
    <div>
      <PageHeader
        title="Seguros"
        description={
          isMaster
            ? 'Cadastre apólices, acompanhe vigências e receba alertas no sino do topo.'
            : 'Visualização dos seguros cadastrados pelo gestor. Alertas de vencimento aparecem no sino no topo da tela.'
        }
        extra={
          isMaster ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Novo seguro
            </Button>
          ) : undefined
        }
        below={
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Row gutter={[12, 12]}>
              <Col xs={12} sm={8}>
                <Card
                  size="small"
                  hoverable
                  onClick={() => setFilter('alert')}
                  styles={{ body: { padding: '10px 14px' } }}
                >
                  <Statistic
                    title="Com alerta"
                    value={summary.alert}
                    valueStyle={{ fontSize: 18, color: '#d48806' }}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={8}>
                <Card
                  size="small"
                  hoverable
                  onClick={() => setFilter('expired')}
                  styles={{ body: { padding: '10px 14px' } }}
                >
                  <Statistic
                    title="Vencidos"
                    value={summary.expired}
                    valueStyle={{ fontSize: 18, color: '#c73e1d' }}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={8}>
                <Card
                  size="small"
                  hoverable
                  onClick={() => setFilter('alert')}
                  styles={{ body: { padding: '10px 14px' } }}
                >
                  <Statistic
                    title="Em breve"
                    value={summary.soon}
                    valueStyle={{ fontSize: 18, color: '#d46b08' }}
                  />
                </Card>
              </Col>
            </Row>
            {isMobile ? (
              <Select
                value={statusFilter}
                onChange={(v) => setFilter(v as StatusFilter)}
                style={{ width: '100%' }}
                options={STATUS_FILTER_OPTIONS}
              />
            ) : (
              <Segmented
                value={statusFilter}
                onChange={(v) => setFilter(v as StatusFilter)}
                options={STATUS_FILTER_OPTIONS}
              />
            )}
          </Space>
        }
      />

      {isMobile ? (
        <MobileCardList
          items={filteredRows}
          loading={loading}
          pageSize={20}
          highlightedKey={highlightId}
          rowKey={(r) => r.id}
          empty={emptyList}
          renderItem={renderInsuranceCard}
        />
      ) : (
        <Card>
          <Table
            rowKey="id"
            loading={loading}
            dataSource={filteredRows}
            columns={columns}
            size="middle"
            scroll={{ x: 'max-content' }}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} item(s)`,
            }}
            onChange={onTableSortChange<WorkspaceInsurance>(setSort)}
            rowClassName={(r) =>
              r.id === highlightId ? 'finance-row-highlight' : ''
            }
            locale={{ emptyText: emptyList }}
          />
        </Card>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Editar seguro' : 'Novo seguro'}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onOk()}
        destroyOnClose
        width={760}
        okText={editingId ? 'Salvar' : 'Cadastrar'}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="title"
            label="Nome / identificação"
            rules={[{ required: true, message: 'Informe um nome ou título' }]}
          >
            <Input placeholder="Ex.: Frota comercial — Apólice 2026" />
          </Form.Item>
          <Form.Item
            name="insuranceType"
            label="Tipo de seguro"
            rules={[{ required: true, message: 'Escolha o tipo' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Busque por tipo…"
              options={typeOptions.map((o) => ({
                value: o.value,
                label: o.label,
              }))}
            />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="insurerName" label="Seguradora (opcional)">
                <Input placeholder="Nome da seguradora" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="policyNumber" label="Apólice / contrato (opcional)">
                <Input placeholder="Número da apólice" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="insuredCapital"
                label="Importância segurada / referência"
                rules={[{ required: true, message: 'Informe o valor' }]}
              >
                <MoneyInput placement="after" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="premiumTotal"
                label="Prêmio total"
                rules={[{ required: true, message: 'Informe o prêmio' }]}
              >
                <MoneyInput placement="after" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="paymentMode"
            label="Pagamento do prêmio"
            rules={[{ required: true }]}
          >
            <Radio.Group optionType="button" buttonStyle="solid" block>
              <Radio.Button value="SINGLE">
                {INSURANCE_PAYMENT_MODE_LABELS.SINGLE}
              </Radio.Button>
              <Radio.Button value="INSTALLMENTS">
                {INSURANCE_PAYMENT_MODE_LABELS.INSTALLMENTS}
              </Radio.Button>
            </Radio.Group>
          </Form.Item>

          {paymentMode === 'INSTALLMENTS' && (
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="installmentCount"
                  label="Quantidade de parcelas"
                  rules={[
                    {
                      required: paymentMode === 'INSTALLMENTS',
                      message: 'Informe o número de parcelas',
                    },
                  ]}
                >
                  <InputNumber min={2} max={120} step={1} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="installmentValue" label="Valor da parcela (opcional)">
                  <MoneyInput placement="after" />
                </Form.Item>
              </Col>
            </Row>
          )}

          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            Coberturas (adicione uma linha por cobertura)
          </Typography.Text>
          <Form.List name="coverages">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...rest }) => (
                  <Row
                    key={key}
                    gutter={8}
                    align="top"
                    style={{ marginBottom: 8 }}
                  >
                    <Col xs={20} md={11}>
                      <Form.Item
                        {...rest}
                        name={[name, 'label']}
                        style={{ marginBottom: isMobile ? 8 : 0 }}
                      >
                        <Input placeholder="Cobertura (ex.: Incêndio, roubo, RC)" />
                      </Form.Item>
                      {isMobile ? (
                        <Form.Item
                          {...rest}
                          name={[name, 'details']}
                          style={{ marginBottom: 0 }}
                        >
                          <Input placeholder="Detalhes / limite (opcional)" />
                        </Form.Item>
                      ) : null}
                    </Col>
                    {!isMobile ? (
                      <Col md={11}>
                        <Form.Item
                          {...rest}
                          name={[name, 'details']}
                          style={{ marginBottom: 0 }}
                        >
                          <Input placeholder="Detalhes / limite (opcional)" />
                        </Form.Item>
                      </Col>
                    ) : null}
                    <Col xs={4} md={2}>
                      <Button
                        type="text"
                        aria-label="Remover cobertura"
                        icon={<MinusCircleOutlined />}
                        onClick={() => remove(name)}
                      />
                    </Col>
                  </Row>
                ))}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                    Adicionar cobertura
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="validityStart"
                label="Início da vigência"
                rules={[{ required: true, message: 'Data inicial' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="validityEnd"
                label="Fim da vigência"
                rules={[{ required: true, message: 'Data final' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="alertDaysBefore"
            label="Avisar quantos dias antes do fim da vigência"
            extra="Usado no sino de notificações e na coluna Situação."
            rules={[{ required: true, message: 'Informe os dias' }]}
          >
            <InputNumber min={1} max={365} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="Observações (opcional)">
            <Input.TextArea rows={3} placeholder="Beneficiários, corretor, cláusulas…" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
