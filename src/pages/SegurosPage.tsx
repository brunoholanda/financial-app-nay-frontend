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
  const role = useAuthStore((s) => s.user?.role);
  const isMaster = role === 'MASTER';

  const [rows, setRows] = useState<WorkspaceInsurance[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm<InsuranceFormValues>();

  const paymentMode = Form.useWatch('paymentMode', form);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchInsurances());
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

  const today = useMemo(() => todayLocalYmd(), []);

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

  const columns: ColumnsType<WorkspaceInsurance> = [
    { title: 'Título', dataIndex: 'title', key: 'title', width: 180 },
    {
      title: 'Tipo',
      dataIndex: 'insuranceType',
      key: 'type',
      width: 200,
      ellipsis: true,
      render: (t: InsuranceType) => INSURANCE_TYPE_LABELS[t] ?? t,
    },
    {
      title: 'Seguradora',
      dataIndex: 'insurerName',
      key: 'insurer',
      ellipsis: true,
      render: (t: string | null) => t || '—',
    },
    {
      title: 'Prêmio',
      dataIndex: 'premiumTotal',
      key: 'premium',
      width: 120,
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
      key: 'vig',
      width: 190,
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
          Seguros
        </Typography.Title>
        {isMaster && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Novo seguro
          </Button>
        )}
      </Space>
      {!isMaster && (
        <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
          Visualização dos seguros cadastrados pelo gestor. Alertas de
          vencimento aparecem no sino no topo da tela.
        </Typography.Paragraph>
      )}
      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'Nenhum seguro cadastrado.' }}
        />
      </Card>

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
                <InputNumber
                  min={0}
                  step={0.01}
                  precision={2}
                  style={{ width: '100%' }}
                  addonAfter="R$"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="premiumTotal"
                label="Prêmio total"
                rules={[{ required: true, message: 'Informe o prêmio' }]}
              >
                <InputNumber
                  min={0}
                  step={0.01}
                  precision={2}
                  style={{ width: '100%' }}
                  addonAfter="R$"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="paymentMode"
            label="Pagamento do prêmio"
            rules={[{ required: true }]}
          >
            <Radio.Group optionType="button" buttonStyle="solid">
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
                  <InputNumber
                    min={0}
                    step={0.01}
                    precision={2}
                    style={{ width: '100%' }}
                    addonAfter="R$"
                  />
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
                  <Row key={key} gutter={8} align="top" style={{ marginBottom: 8 }}>
                    <Col flex="auto">
                      <Form.Item
                        {...rest}
                        name={[name, 'label']}
                        style={{ marginBottom: 0 }}
                      >
                        <Input placeholder="Cobertura (ex.: Incêndio, roubo, RC)" />
                      </Form.Item>
                    </Col>
                    <Col flex="auto">
                      <Form.Item
                        {...rest}
                        name={[name, 'details']}
                        style={{ marginBottom: 0 }}
                      >
                        <Input placeholder="Detalhes / limite (opcional)" />
                      </Form.Item>
                    </Col>
                    <Col>
                      <MinusCircleOutlined
                        style={{ marginTop: 8, color: '#999' }}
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
