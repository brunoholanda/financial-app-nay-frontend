import {
  Card,
  Col,
  Row,
  Spin,
  Statistic,
  Space,
  Typography,
} from 'antd';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  WalletOutlined,
  SyncOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { useTheme } from 'styled-components';
import { useEffect, useMemo, useState } from 'react';
import { fetchDashboardSummary } from '../services/financeApi';
import type { DashboardSummary, LedgerType } from '../types';
import { Column, Pie } from '@ant-design/charts';
import type { PieConfig } from '@ant-design/charts';
import { usePeriodStore } from '../store/periodStore';
import { MonthSelector } from '../components/MonthSelector';

function formatBRL(n: string | number) {
  const v = typeof n === 'number' ? n : Number.parseFloat(n);
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const DONUT_PALETTE_INCOME = [
  '#157a62',
  '#1a936f',
  '#2dbf8f',
  '#53d9a9',
  '#8aecce',
];

const DONUT_PALETTE_EXPENSE = [
  '#b83518',
  '#c73e1d',
  '#dd5e3f',
  '#e98665',
  '#f8b699',
];

type DonutDatum = { nome: string; valor: number };

function buildCategorySlices(data: DashboardSummary | null, type: LedgerType) {
  if (!data?.byCategory?.length) return [];
  return data.byCategory
    .filter((c) => c.type === type && Number.parseFloat(c.total) > 0)
    .map((c) => ({
      nome: c.categoryName,
      valor: Number.parseFloat(c.total),
    }))
    .sort((a, b) => b.valor - a.valor);
}

function donutConfig(data: DonutDatum[], colors: string[]): PieConfig {
  return {
    data,
    angleField: 'valor',
    colorField: 'nome',
    innerRadius: 0.64,
    radius: 0.92,
    height: 300,
    color: colors.length
      ? (_: DonutDatum, index: number) => colors[index % colors.length]
      : undefined,
    legend: {
      position: 'bottom',
    },
    label: false,
    tooltip: {
      title: '',
      formatter: ({ nome, valor }: { nome: string; valor: number }) => ({
        name: nome ?? '',
        value: formatBRL(valor ?? 0),
      }),
    },
  };
}

export function DashboardPage() {
  const theme = useTheme();
  const yearMonth = usePeriodStore((s) => s.yearMonth);
  const [y, m] = useMemo(() => {
    const p = yearMonth.split('-').map(Number);
    return [p[0], p[1]];
  }, [yearMonth]);

  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ok = true;
    setLoading(true);
    fetchDashboardSummary({ year: y, month: m })
      .then((d) => ok && setData(d))
      .catch(() => {
        /* mensagem via interceptor axios */
      })
      .finally(() => ok && setLoading(false));
    return () => {
      ok = false;
    };
  }, [y, m]);

  const columnData = useMemo(() => {
    if (!data?.byCategory?.length) return [];
    return data.byCategory.map((c) => ({
      categoria: c.categoryName,
      tipo: c.type === 'INCOME' ? 'Receita' : 'Despesa',
      valor: Number.parseFloat(c.total),
    }));
  }, [data]);

  const donutIncomeByCat = useMemo(
    () => buildCategorySlices(data, 'INCOME'),
    [data],
  );

  const donutExpenseByCat = useMemo(
    () => buildCategorySlices(data, 'EXPENSE'),
    [data],
  );

  const savingsBarData = useMemo(() => {
    if (!data?.savingsByMonth?.length) return [];
    return data.savingsByMonth.map((m) => ({
      mes: m.label,
      economia: Number.parseFloat(m.totalSaved),
    }));
  }, [data]);

  const savingsMonthHasData = useMemo(() => {
    const v = Number.parseFloat(data?.savingsInCompetenceMonth ?? '0');
    return v > 0;
  }, [data?.savingsInCompetenceMonth]);

  const savingsChartHasBars = useMemo(
    () => savingsBarData.some((d) => d.economia > 0),
    [savingsBarData],
  );

  const donutIncomeOrigin = useMemo(() => {
    if (!data) return [];
    const u = Number.parseFloat(data.singlesIncomeTotal ?? '0');
    const r = Number.parseFloat(data.recurringIncomeTotal ?? '0');
    const slices: DonutDatum[] = [];
    if (u > 0) slices.push({ nome: 'Únicos no mês', valor: u });
    if (r > 0) slices.push({ nome: 'Recorrentes', valor: r });
    return slices;
  }, [data]);

  const donutExpenseOrigin = useMemo(() => {
    if (!data) return [];
    const u = Number.parseFloat(data.singlesExpenseTotal ?? '0');
    const r = Number.parseFloat(data.recurringExpenseTotal ?? '0');
    const slices: DonutDatum[] = [];
    if (u > 0) slices.push({ nome: 'Únicos no mês', valor: u });
    if (r > 0) slices.push({ nome: 'Recorrentes', valor: r });
    return slices;
  }, [data]);

  const incomePieConfig = useMemo(
    () =>
      donutIncomeByCat.length
        ? donutConfig(donutIncomeByCat, DONUT_PALETTE_INCOME)
        : null,
    [donutIncomeByCat],
  );

  const expensePieConfig = useMemo(
    () =>
      donutExpenseByCat.length
        ? donutConfig(donutExpenseByCat, DONUT_PALETTE_EXPENSE)
        : null,
    [donutExpenseByCat],
  );

  const incomeOriginPieConfig = useMemo(
    () =>
      donutIncomeOrigin.length
        ? donutConfig(donutIncomeOrigin, [
            theme.colors.income,
            DONUT_PALETTE_INCOME[1],
          ])
        : null,
    [donutIncomeOrigin, theme.colors.income],
  );

  const expenseOriginPieConfig = useMemo(
    () =>
      donutExpenseOrigin.length
        ? donutConfig(donutExpenseOrigin, [
            theme.colors.expense,
            DONUT_PALETTE_EXPENSE[1],
          ])
        : null,
    [donutExpenseOrigin, theme.colors.expense],
  );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
      </div>
    );
  }

  const balanceNum = Number.parseFloat(data?.balance ?? '0');

  return (
    <>
      <Space
        style={{
          width: '100%',
          justifyContent: 'space-between',
          marginBottom: 16,
          flexWrap: 'wrap',
        }}
        align="start"
      >
        <Typography.Title level={4} style={{ margin: 0 }}>
          Dashboard · competência {String(m).padStart(2, '0')}/{y}
        </Typography.Title>
        <MonthSelector />
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Receitas (único + recorrente)"
              value={formatBRL(data?.totalIncome ?? '0')}
              prefix={<ArrowUpOutlined style={{ color: theme.colors.income }} />}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Despesas (único + recorrente)"
              value={formatBRL(data?.totalExpense ?? '0')}
              prefix={
                <ArrowDownOutlined style={{ color: theme.colors.expense }} />
              }
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Saldo no mês"
              value={formatBRL(data?.balance ?? '0')}
              prefix={
                <WalletOutlined
                  style={{
                    color:
                      balanceNum >= 0
                        ? theme.colors.income
                        : theme.colors.expense,
                  }}
                />
              }
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Economia registrada neste mês"
              value={formatBRL(data?.savingsInCompetenceMonth ?? '0')}
              prefix={
                <TrophyOutlined style={{ color: theme.colors.income }} />
              }
            />
            {!savingsMonthHasData && (
              <Typography.Text
                type="secondary"
                style={{ display: 'block', marginTop: 8, fontSize: 12 }}
              >
                Cadastre vantagens em Economias ou altere o mês no topo.
              </Typography.Text>
            )}
          </Card>
        </Col>
        <Col xs={24} md={16}>
          <Card title="Economias por mês (últimos 12 até esta competência)">
            {!savingsChartHasBars ? (
              <Typography.Text type="secondary">
                Ainda não há economias registradas nesta janela de 12 meses.
              </Typography.Text>
            ) : (
              <Column
                height={280}
                data={savingsBarData}
                xField="mes"
                yField="economia"
                color={theme.colors.income}
                tooltip={{
                  title: '',
                  formatter: (datum: { mes?: string; economia?: number }) => ({
                    name: datum.mes ?? '',
                    value: formatBRL(datum.economia ?? 0),
                  }),
                }}
              />
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} md={12}>
          <Card size="small" title="Detalhe · receitas">
            <Typography.Text type="secondary">
              Únicos:{' '}
              {formatBRL(data?.singlesIncomeTotal ?? '0')}
            </Typography.Text>
            <br />
            <Typography.Text type="secondary">
              <SyncOutlined /> Recorrentes:{' '}
              {formatBRL(data?.recurringIncomeTotal ?? '0')}
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card size="small" title="Detalhe · despesas">
            <Typography.Text type="secondary">
              Únicas:{' '}
              {formatBRL(data?.singlesExpenseTotal ?? '0')}
            </Typography.Text>
            <br />
            <Typography.Text type="secondary">
              <SyncOutlined /> Recorrentes:{' '}
              {formatBRL(data?.recurringExpenseTotal ?? '0')}
            </Typography.Text>
          </Card>
        </Col>
      </Row>

      <Typography.Title level={5} style={{ marginTop: 24, marginBottom: 8 }}>
        Visão donut
      </Typography.Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title="Receitas por categoria"
          >
            {incomePieConfig ? (
              <Pie {...incomePieConfig} />
            ) : (
              <Typography.Text type="secondary">
                Sem receitas por categoria neste mês.
              </Typography.Text>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="Despesas por categoria">
            {expensePieConfig ? (
              <Pie {...expensePieConfig} />
            ) : (
              <Typography.Text type="secondary">
                Sem despesas por categoria neste mês.
              </Typography.Text>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="Receitas · únicos × recorrentes">
            {incomeOriginPieConfig ? (
              <Pie {...incomeOriginPieConfig} />
            ) : (
              <Typography.Text type="secondary">
                Sem receitas neste recorte para compor o gráfico.
              </Typography.Text>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="Despesas · únicos × recorrentes">
            {expenseOriginPieConfig ? (
              <Pie {...expenseOriginPieConfig} />
            ) : (
              <Typography.Text type="secondary">
                Sem despesas neste recorte para compor o gráfico.
              </Typography.Text>
            )}
          </Card>
        </Col>
      </Row>

      <Row style={{ marginTop: 24 }}>
        <Col span={24}>
          <Card title="Por categoria nesta competência (colunas)">
            {columnData.length === 0 ? (
              <div style={{ color: theme.colors.textMuted }}>
                Sem lançamentos nem recorrências neste mês.
              </div>
            ) : (
              <Column
                height={340}
                data={columnData}
                xField="categoria"
                yField="valor"
                seriesField="tipo"
                isGroup={true}
                colorField="tipo"
                color={({ tipo }: { tipo: string }) =>
                  tipo === 'Receita' ? theme.colors.income : theme.colors.expense
                }
              />
            )}
          </Card>
        </Col>
      </Row>
    </>
  );
}
