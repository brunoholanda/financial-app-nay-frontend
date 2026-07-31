import {
  Card,
  Col,
  Row,
  Spin,
  Statistic,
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
import { Link } from 'react-router-dom';
import { fetchDashboardSummary } from '../services/financeApi';
import type { DashboardSummary, LedgerType } from '../types';
import { Column, Pie } from '@ant-design/charts';
import type { PieConfig } from '@ant-design/charts';
import { usePeriodStore } from '../store/periodStore';
import { MonthSelector } from '../components/MonthSelector';
import { PageHeader } from '../components/PageHeader';
import { useIsMobile } from '../hooks/useIsMobile';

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

function donutConfig(
  data: DonutDatum[],
  colors: string[],
  height = 300,
): PieConfig {
  return {
    data,
    angleField: 'valor',
    colorField: 'nome',
    innerRadius: 0.64,
    radius: 0.92,
    height,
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

function ChartEmpty({
  text,
  to,
  linkLabel,
}: {
  text: string;
  to: string;
  linkLabel: string;
}) {
  return (
    <Typography.Text type="secondary">
      {text}{' '}
      <Link to={to}>{linkLabel}</Link>
    </Typography.Text>
  );
}

export function DashboardPage() {
  const theme = useTheme();
  const isMobile = useIsMobile();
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

  const donutHeight = isMobile ? 240 : 300;

  const incomePieConfig = useMemo(
    () =>
      donutIncomeByCat.length
        ? donutConfig(donutIncomeByCat, DONUT_PALETTE_INCOME, donutHeight)
        : null,
    [donutIncomeByCat, donutHeight],
  );

  const expensePieConfig = useMemo(
    () =>
      donutExpenseByCat.length
        ? donutConfig(donutExpenseByCat, DONUT_PALETTE_EXPENSE, donutHeight)
        : null,
    [donutExpenseByCat, donutHeight],
  );

  const incomeOriginPieConfig = useMemo(
    () =>
      donutIncomeOrigin.length
        ? donutConfig(
            donutIncomeOrigin,
            [theme.colors.income, DONUT_PALETTE_INCOME[1]],
            donutHeight,
          )
        : null,
    [donutIncomeOrigin, theme.colors.income, donutHeight],
  );

  const expenseOriginPieConfig = useMemo(
    () =>
      donutExpenseOrigin.length
        ? donutConfig(
            donutExpenseOrigin,
            [theme.colors.expense, DONUT_PALETTE_EXPENSE[1]],
            donutHeight,
          )
        : null,
    [donutExpenseOrigin, theme.colors.expense, donutHeight],
  );

  const balanceNum = Number.parseFloat(data?.balance ?? '0');

  return (
    <>
      <PageHeader
        title={`Dashboard · competência ${String(m).padStart(2, '0')}/${y}`}
        description="Resumo de receitas, despesas, economias e distribuição do mês."
        below={<MonthSelector />}
      />

      <Spin spinning={loading}>
        <Row gutter={[16, 16]}>
          <Col xs={12} md={8}>
            <Card>
              <Statistic
                title="Receitas (único + recorrente)"
                value={formatBRL(data?.totalIncome ?? '0')}
                prefix={<ArrowUpOutlined style={{ color: theme.colors.income }} />}
              />
            </Card>
          </Col>
          <Col xs={12} md={8}>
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
                  Cadastre vantagens em{' '}
                  <Link to="/economias">Economias</Link> ou altere o mês.
                </Typography.Text>
              )}
            </Card>
          </Col>
          <Col xs={24} md={16}>
            <Card title="Economias por mês (últimos 12 até esta competência)">
              {!savingsChartHasBars ? (
                <ChartEmpty
                  text="Ainda não há economias registradas nesta janela de 12 meses."
                  to="/economias"
                  linkLabel="Ir para Economias"
                />
              ) : (
                <Column
                  height={isMobile ? 220 : 280}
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
            <Card size="small" title="Receitas por categoria">
              {incomePieConfig ? (
                <Pie {...incomePieConfig} />
              ) : (
                <ChartEmpty
                  text="Sem receitas por categoria neste mês."
                  to="/transactions"
                  linkLabel="Ir para Lançamentos"
                />
              )}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card size="small" title="Despesas por categoria">
              {expensePieConfig ? (
                <Pie {...expensePieConfig} />
              ) : (
                <ChartEmpty
                  text="Sem despesas por categoria neste mês."
                  to="/transactions"
                  linkLabel="Ir para Lançamentos"
                />
              )}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card size="small" title="Receitas · únicos × recorrentes">
              {incomeOriginPieConfig ? (
                <Pie {...incomeOriginPieConfig} />
              ) : (
                <ChartEmpty
                  text="Sem receitas neste recorte para compor o gráfico."
                  to="/transactions"
                  linkLabel="Ir para Lançamentos"
                />
              )}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card size="small" title="Despesas · únicos × recorrentes">
              {expenseOriginPieConfig ? (
                <Pie {...expenseOriginPieConfig} />
              ) : (
                <ChartEmpty
                  text="Sem despesas neste recorte para compor o gráfico."
                  to="/transactions"
                  linkLabel="Ir para Lançamentos"
                />
              )}
            </Card>
          </Col>
        </Row>

        <Row style={{ marginTop: 24 }}>
          <Col span={24}>
            <Card title="Por categoria nesta competência (colunas)">
              {columnData.length === 0 ? (
                <ChartEmpty
                  text="Sem lançamentos nem recorrências neste mês."
                  to="/transactions"
                  linkLabel="Ir para Lançamentos"
                />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <div
                    style={{
                      minWidth: isMobile
                        ? Math.max(320, columnData.length * 56)
                        : undefined,
                    }}
                  >
                    <Column
                      height={isMobile ? 260 : 340}
                      data={columnData}
                      xField="categoria"
                      yField="valor"
                      seriesField="tipo"
                      isGroup={true}
                      colorField="tipo"
                      color={({ tipo }: { tipo: string }) =>
                        tipo === 'Receita'
                          ? theme.colors.income
                          : theme.colors.expense
                      }
                    />
                  </div>
                </div>
              )}
            </Card>
          </Col>
        </Row>
      </Spin>
    </>
  );
}
