import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  Col,
  Collapse,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Pie, Column } from '@ant-design/charts';
import type { PieConfig } from '@ant-design/charts';
import {
  FilterOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAuthStore } from '../store/authStore';
import type {
  Investment,
  InvestmentAnalyticsSummary,
  WorkspaceAccount,
} from '../types';
import {
  createInvestment,
  fetchInvestments,
  fetchInvestmentsAnalytics,
  fetchWorkspaceAccounts,
} from '../services/financeApi';
import {
  INVESTMENT_CATEGORY_OPTIONS,
  INVESTMENT_INSTRUMENT_OPTIONS,
  INVESTMENT_LIQUIDITY_OPTIONS,
  INVESTMENT_YIELD_TYPE_OPTIONS,
  categoryLabel,
  instrumentLabel,
  liquidityLabel,
} from '../data/investmentTaxonomy';
import { detachPromise } from '../utils/detachPromise';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MoneyInput } from '../components/MoneyInput';
import { MobileCardList } from '../components/MobileCardList';
import { FilterBar } from '../components/FilterBar';
import { useIsMobile } from '../hooks/useIsMobile';
import {
  INVESTMENT_SORT_FIELDS,
  compareDate,
  compareNumber,
  compareText,
  onTableSortChange,
  sanitizeListSort,
  sortOrderForColumn,
  type TableSortState,
} from '../utils/tableSort';

function brl(n: string | number) {
  const v = typeof n === 'number' ? n : Number.parseFloat(String(n));
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function profitPct(inv: number, cur: number): number | null {
  if (inv <= 0) return null;
  return ((cur - inv) / inv) * 100;
}

const INV_PALETTE = [
  '#0f274d',
  '#1f4f8f',
  '#2f6fcd',
  '#4aa4f5',
  '#7ec8fb',
];

function donutConfig(
  data: { nome: string; valor: number }[],
  colors?: string[],
  height = 280,
): PieConfig {
  return {
    data,
    angleField: 'valor',
    colorField: 'nome',
    innerRadius: 0.64,
    radius: 0.92,
    height,
    color: colors?.length
      ? (_: { nome: string; valor: number }, index: number) =>
          colors[index % colors.length]
      : undefined,
    legend: {
      position: 'bottom',
    },
    label: false,
    tooltip: {
      title: '',
      formatter: ({ nome, valor }: { nome: string; valor: number }) => ({
        name: nome ?? '',
        value: brl(valor ?? 0),
      }),
    },
  };
}

export function InvestmentsPage() {
  const master = useAuthStore((s) => s.user?.role === 'MASTER');
  const isMobile = useIsMobile();
  const [summary, setSummary] = useState<InvestmentAnalyticsSummary | null>(
    null,
  );
  const [rows, setRows] = useState<Investment[]>([]);
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<{
    workspaceAccountId?: string;
    type?: string;
    liquidity?: string;
  }>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [sort, setSort] = useState<TableSortState | undefined>();
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const ac = await fetchWorkspaceAccounts();
      setAccounts(ac);
      const params: {
        workspaceAccountId?: string;
        type?: string;
        liquidity?: string;
        sortBy?: string;
        order?: 'ASC' | 'DESC';
      } = {
        ...sanitizeListSort(sort, INVESTMENT_SORT_FIELDS),
      };
      if (filters.workspaceAccountId)
        params.workspaceAccountId = filters.workspaceAccountId;
      if (filters.type) params.type = filters.type;
      if (filters.liquidity) params.liquidity = filters.liquidity;
      const [s, list] = await Promise.all([
        fetchInvestmentsAnalytics(),
        fetchInvestments(params),
      ]);
      setSummary(s);
      setRows(list);
    } catch {
      /* Erro já exibido pelo interceptor do axios */
    } finally {
      setLoading(false);
    }
  }, [filters.workspaceAccountId, filters.type, filters.liquidity, sort]);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

  const pieAccounts = useMemo(() => {
    if (!summary?.byAccount?.length) return [];
    return summary.byAccount.map((x) => ({
      nome: x.accountName,
      valor: Number.parseFloat(x.current),
    }));
  }, [summary]);

  const pieCategories = useMemo(() => {
    if (!summary?.byCategory?.length) return [];
    return summary.byCategory.map((x) => ({
      nome: categoryLabel(x.category),
      valor: Number.parseFloat(x.current),
    }));
  }, [summary]);

  const columnByType = useMemo(() => {
    if (!summary?.byType?.length) return [];
    return summary.byType.map((x) => ({
      tipo:
        instrumentLabel(x.type).length > 40
          ? `${instrumentLabel(x.type).slice(0, 38)}…`
          : instrumentLabel(x.type),
      valor: Number.parseFloat(x.current),
    }));
  }, [summary]);

  const columns: ColumnsType<Investment> = [
    {
      title: 'Nome',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => compareText(a.name, b.name),
      sortOrder: sortOrderForColumn(sort, 'name'),
      render: (t: string, r) => (
        <Link to={`/investments/${r.id}`}>{t}</Link>
      ),
    },
    {
      title: 'Conta',
      key: 'workspaceAccount.name',
      ellipsis: true,
      sorter: (a, b) =>
        compareText(a.workspaceAccount?.name, b.workspaceAccount?.name),
      sortOrder: sortOrderForColumn(sort, 'workspaceAccount.name'),
      render: (_, r) => r.workspaceAccount?.name ?? '—',
    },
    {
      title: 'Tipo',
      key: 'instrumentType',
      width: 220,
      ellipsis: true,
      sorter: (a, b) =>
        compareText(
          instrumentLabel(a.instrumentType),
          instrumentLabel(b.instrumentType),
        ),
      sortOrder: sortOrderForColumn(sort, 'instrumentType'),
      render: (_, r) => instrumentLabel(r.instrumentType),
    },
    {
      title: 'Investido',
      key: 'investedAmount',
      sorter: (a, b) => compareNumber(a.investedAmount, b.investedAmount),
      sortOrder: sortOrderForColumn(sort, 'investedAmount'),
      render: (_, r) => brl(r.investedAmount),
    },
    {
      title: 'Atual',
      key: 'currentAmount',
      sorter: (a, b) => compareNumber(a.currentAmount, b.currentAmount),
      sortOrder: sortOrderForColumn(sort, 'currentAmount'),
      render: (_, r) => brl(r.currentAmount),
    },
    {
      title: 'Rentab. %',
      key: 'yc',
      sorter: (a, b) => {
        const pa =
          profitPct(
            Number.parseFloat(a.investedAmount),
            Number.parseFloat(a.currentAmount),
          ) ?? Number.NEGATIVE_INFINITY;
        const pb =
          profitPct(
            Number.parseFloat(b.investedAmount),
            Number.parseFloat(b.currentAmount),
          ) ?? Number.NEGATIVE_INFINITY;
        return pa - pb;
      },
      sortOrder: sortOrderForColumn(sort, 'yc'),
      render: (_, r) => {
        const p = profitPct(
          Number.parseFloat(r.investedAmount),
          Number.parseFloat(r.currentAmount),
        );
        return p == null ? '—' : `${p >= 0 ? '+' : ''}${p.toFixed(2)} %`;
      },
    },
    {
      title: 'Liquidez',
      key: 'liquidityType',
      width: 130,
      sorter: (a, b) =>
        compareText(
          liquidityLabel(a.liquidityType),
          liquidityLabel(b.liquidityType),
        ),
      sortOrder: sortOrderForColumn(sort, 'liquidityType'),
      render: (_, r) => liquidityLabel(r.liquidityType),
    },
    {
      title: 'Vencimento',
      key: 'endDate',
      sorter: (a, b) => compareDate(a.endDate, b.endDate),
      sortOrder: sortOrderForColumn(sort, 'endDate'),
      render: (_, r) =>
        r.endDate ? dayjs(r.endDate).format('DD/MM/YYYY') : '—',
    },
  ];

  const onCreate = async () => {
    const v = await form.validateFields();
    const inv = Number(v.investedAmount ?? 0);
    const curVal =
      v.currentAmount != null && v.currentAmount !== ''
        ? Number(v.currentAmount)
        : inv;
    await createInvestment({
      workspaceAccountId: v.workspaceAccountId,
      name: String(v.name).trim(),
      type: v.type,
      category: v.category,
      investedAmount: inv,
      currentAmount: curVal,
      yieldType: v.yieldType,
      indexer: v.indexer?.trim() ?? null,
      rate: v.rate ?? null,
      startDate: (v.startDate as dayjs.Dayjs).format('YYYY-MM-DD'),
      endDate: v.endDate
        ? (v.endDate as dayjs.Dayjs).format('YYYY-MM-DD')
        : null,
      liquidity: v.liquidity,
    });
    setModalOpen(false);
    form.resetFields();
    await load();
  };

  const invested = summary ? Number.parseFloat(summary.totalInvested) : 0;
  const current = summary ? Number.parseFloat(summary.totalCurrent) : 0;
  const profit = summary ? Number.parseFloat(summary.profitLoss) : 0;

  const filtersActive = !!(
    filters.workspaceAccountId ||
    filters.type ||
    filters.liquidity
  );

  const clearFilters = () => setFilters({});

  const emptyList = (
    <AppEmpty
      filtered={filtersActive}
      description={
        filtersActive
          ? 'Nenhum investimento com os filtros atuais.'
          : 'Nenhum investimento registrado neste espaço.'
      }
      onClearFilters={filtersActive ? clearFilters : undefined}
      actionLabel={!filtersActive && master ? 'Novo investimento' : undefined}
      onAction={
        !filtersActive && master ? () => setModalOpen(true) : undefined
      }
    />
  );

  const filterControls = (
    <FilterBar>
      <Select
        allowClear
        placeholder="Conta"
        style={{ minWidth: 200 }}
        value={filters.workspaceAccountId}
        options={accounts.map((a) => ({
          value: a.id,
          label: a.name,
        }))}
        onChange={(v) =>
          setFilters((f) => ({ ...f, workspaceAccountId: v ?? undefined }))
        }
      />
      <Select
        allowClear
        placeholder="Tipo de instrumento"
        style={{ minWidth: 260 }}
        showSearch
        optionFilterProp="label"
        value={filters.type}
        options={INVESTMENT_INSTRUMENT_OPTIONS}
        onChange={(v) => setFilters((f) => ({ ...f, type: v ?? undefined }))}
      />
      <Select
        allowClear
        placeholder="Liquidez"
        style={{ width: 200 }}
        value={filters.liquidity}
        options={INVESTMENT_LIQUIDITY_OPTIONS}
        onChange={(v) => setFilters((f) => ({ ...f, liquidity: v ?? undefined }))}
      />
      {filtersActive && <Button onClick={clearFilters}>Limpar filtros</Button>}
      <Space size={6}>
        <Badge count={rows.length} showZero color="#1677ff" />
        <Typography.Text type="secondary">posições</Typography.Text>
      </Space>
    </FilterBar>
  );

  return (
    <div style={{ width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <PageHeader
        title="Investimentos"
        description="Posições, rentabilidade e distribuição por conta, categoria e instrumento."
        extra={
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={() => detachPromise(load())}>
              Atualizar
            </Button>
            {master && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setModalOpen(true)}
              >
                Novo investimento
              </Button>
            )}
          </Space>
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={8}>
          <Card size="small">
            <Statistic title="Total investido" value={brl(invested)} />
          </Card>
        </Col>
        <Col xs={12} sm={8}>
          <Card size="small">
            <Statistic title="Valor atual" value={brl(current)} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="Ganho / perda"
              value={brl(profit)}
              valueStyle={{
                color: profit >= 0 ? '#1a936f' : '#c73e1d',
              }}
            />
            {summary?.profitLossPercent != null && (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {summary.profitLossPercent >= 0 ? '+' : ''}
                {summary.profitLossPercent.toFixed(2)} % sobre o investido
              </Typography.Text>
            )}
          </Card>
        </Col>
      </Row>

      {isMobile ? (
        <Collapse
          style={{ marginBottom: 16 }}
          items={[
            {
              key: 'filters',
              label: (
                <Space size={6}>
                  <FilterOutlined />
                  Filtros
                  {filtersActive ? <Badge dot /> : null}
                </Space>
              ),
              children: filterControls,
            },
          ]}
        />
      ) : (
        <Card size="small" style={{ marginBottom: 16 }}>
          {filterControls}
        </Card>
      )}

      {isMobile ? (
        <div style={{ marginBottom: 16 }}>
          <MobileCardList
            items={rows}
            loading={loading}
            pageSize={20}
            rowKey={(r) => r.id}
            empty={emptyList}
            renderItem={(r) => {
              const p = profitPct(
                Number.parseFloat(r.investedAmount),
                Number.parseFloat(r.currentAmount),
              );
              return (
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
                      <Link to={`/investments/${r.id}`}>
                        <Typography.Text strong>{r.name}</Typography.Text>
                      </Link>
                      <Typography.Text
                        type="secondary"
                        style={{ fontSize: 12, display: 'block' }}
                      >
                        {instrumentLabel(r.instrumentType)}
                      </Typography.Text>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <Typography.Text strong style={{ display: 'block' }}>
                        {brl(r.currentAmount)}
                      </Typography.Text>
                      {p != null ? (
                        <Typography.Text
                          style={{
                            fontSize: 12,
                            color: p >= 0 ? '#1a936f' : '#c73e1d',
                          }}
                        >
                          {p >= 0 ? '+' : ''}
                          {p.toFixed(2)} %
                        </Typography.Text>
                      ) : null}
                    </div>
                  </div>

                  <Typography.Text
                    type="secondary"
                    style={{ fontSize: 12, display: 'block', marginTop: 8 }}
                  >
                    Investido {brl(r.investedAmount)} ·{' '}
                    {liquidityLabel(r.liquidityType)}
                  </Typography.Text>
                  <Typography.Text
                    type="secondary"
                    style={{ fontSize: 12, display: 'block' }}
                  >
                    {r.workspaceAccount?.name ?? 'Sem conta'}
                    {r.endDate
                      ? ` · vence ${dayjs(r.endDate).format('DD/MM/YYYY')}`
                      : ''}
                  </Typography.Text>
                </Card>
              );
            }}
          />
        </div>
      ) : (
        <Table<Investment>
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          size="middle"
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (t) => `${t} item(s)`,
          }}
          scroll={{ x: 'max-content' }}
          onChange={onTableSortChange<Investment>(setSort)}
          style={{ marginBottom: 16 }}
          locale={{ emptyText: emptyList }}
        />
      )}

      <Collapse
        items={[
          {
            key: 'charts',
            label: 'Gráficos de distribuição',
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={8}>
                  <Card title="Por conta" size="small">
                    {pieAccounts.length ? (
                      <Pie
                        {...donutConfig(
                          pieAccounts,
                          INV_PALETTE,
                          isMobile ? 230 : 280,
                        )}
                      />
                    ) : (
                      <AppEmpty description="Sem dados para o gráfico." />
                    )}
                  </Card>
                </Col>
                <Col xs={24} lg={8}>
                  <Card title="Por categoria" size="small">
                    {pieCategories.length ? (
                      <Pie
                        {...donutConfig(
                          pieCategories,
                          INV_PALETTE,
                          isMobile ? 230 : 280,
                        )}
                      />
                    ) : (
                      <AppEmpty description="Sem dados para o gráfico." />
                    )}
                  </Card>
                </Col>
                <Col xs={24} lg={8}>
                  <Card title="Por tipo de instrumento" size="small">
                    {columnByType.length ? (
                      <div style={{ overflowX: 'auto' }}>
                        <div
                          style={{
                            minWidth: isMobile
                              ? Math.max(300, columnByType.length * 64)
                              : undefined,
                          }}
                        >
                          <Column
                            height={isMobile ? 240 : 280}
                            data={columnByType}
                            xField="tipo"
                            yField="valor"
                          />
                        </div>
                      </div>
                    ) : (
                      <AppEmpty description="Sem dados para o gráfico." />
                    )}
                  </Card>
                </Col>
              </Row>
            ),
          },
        ]}
      />

      <Modal
        title="Novo investimento"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => onCreate()}
        destroyOnClose
        width={640}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item
            name="workspaceAccountId"
            label="Conta vinculada"
            rules={[{ required: true, message: 'Selecione a conta' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              options={accounts.map((a) => ({
                value: a.id,
                label: a.name,
              }))}
              placeholder="Obrigatório — conta do espaço"
            />
          </Form.Item>
          <Form.Item
            name="name"
            label="Nome"
            rules={[{ required: true, message: 'Informe o nome' }]}
          >
            <Input placeholder="Ex.: CDB Banco Inter 120% CDI" />
          </Form.Item>
          <Form.Item
            name="type"
            label="Tipo de instrumento"
            rules={[{ required: true }]}
          >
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
            label="Valor investido (principal)"
            rules={[{ required: true }]}
          >
            <MoneyInput step={100} />
          </Form.Item>
          <Form.Item
            name="currentAmount"
            label="Valor atual de mercado (opcional)"
          >
            <MoneyInput step={100} />
          </Form.Item>
          <Form.Item
            name="yieldType"
            label="Tipo de rentabilidade"
            rules={[{ required: true }]}
          >
            <Select options={INVESTMENT_YIELD_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item name="indexer" label="Indexador (CDI, IPCA, SELIC…)">
            <Input allowClear placeholder="Opcional" />
          </Form.Item>
          <Form.Item
            name="rate"
            label="Taxa (ex.: 110 para % CDI ou taxa nominal)"
          >
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="startDate"
            label="Data de início"
            rules={[{ required: true }]}
            initialValue={dayjs()}
          >
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="endDate" label="Vencimento (opcional)">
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
    </div>
  );
}
