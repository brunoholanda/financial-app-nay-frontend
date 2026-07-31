import {
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Tag,
  Typography,
  Popconfirm,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { App } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import type { SavingsEntry } from '../types';
import {
  createSavingsEntry,
  deleteSavingsEntry,
  fetchSavingsEntries,
  updateSavingsEntry,
} from '../services/financeApi';
import { detachPromise } from '../utils/detachPromise';
import { useAuthStore } from '../store/authStore';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MoneyInput } from '../components/MoneyInput';
import { MobileCardList } from '../components/MobileCardList';
import { useIsMobile } from '../hooks/useIsMobile';
import {
  SAVINGS_SORT_FIELDS,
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

interface SavingFormValues {
  title: string;
  referenceAmount: number;
  paidAmount: number;
  date: Dayjs;
  description?: string;
}

export function EconomiasPage() {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const role = useAuthStore((s) => s.user?.role);
  const isMaster = role === 'MASTER';

  const [rows, setRows] = useState<SavingsEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<TableSortState | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm<SavingFormValues>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchSavingsEntries(sanitizeListSort(sort, SAVINGS_SORT_FIELDS)));
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, [sort]);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldValue('date', dayjs());
    setModalOpen(true);
  };

  const openEdit = (r: SavingsEntry) => {
    setEditingId(r.id);
    form.setFieldsValue({
      title: r.title,
      referenceAmount: Number.parseFloat(r.referenceAmount),
      paidAmount: Number.parseFloat(r.paidAmount),
      date: dayjs(r.date),
      description: r.description ?? undefined,
    });
    setModalOpen(true);
  };

  const onOk = async () => {
    const v = await form.validateFields();
    const dateStr = v.date.format('YYYY-MM-DD');
    if (v.referenceAmount + 1e-9 < v.paidAmount) {
      message.error(
        'O valor de referência deve ser maior ou igual ao valor pago.',
      );
      return;
    }
    if (editingId) {
      await updateSavingsEntry(editingId, {
        title: v.title.trim(),
        referenceAmount: v.referenceAmount,
        paidAmount: v.paidAmount,
        date: dateStr,
        description: v.description?.trim() || null,
      });
      message.success('Economia atualizada');
    } else {
      await createSavingsEntry({
        title: v.title.trim(),
        referenceAmount: v.referenceAmount,
        paidAmount: v.paidAmount,
        date: dateStr,
        description: v.description?.trim(),
      });
      message.success('Economia registrada');
    }
    setModalOpen(false);
    detachPromise(load());
  };

  const columns: ColumnsType<SavingsEntry> = [
    {
      title: 'Título',
      dataIndex: 'title',
      key: 'title',
      width: 200,
      sorter: (a, b) => compareText(a.title, b.title),
      sortOrder: sortOrderForColumn(sort, 'title'),
    },
    {
      title: 'Referência',
      dataIndex: 'referenceAmount',
      key: 'referenceAmount',
      sorter: (a, b) => compareNumber(a.referenceAmount, b.referenceAmount),
      sortOrder: sortOrderForColumn(sort, 'referenceAmount'),
      render: (t: string) => formatBRL(t),
    },
    {
      title: 'Pago',
      dataIndex: 'paidAmount',
      key: 'paidAmount',
      sorter: (a, b) => compareNumber(a.paidAmount, b.paidAmount),
      sortOrder: sortOrderForColumn(sort, 'paidAmount'),
      render: (t: string) => formatBRL(t),
    },
    {
      title: 'Economizado',
      dataIndex: 'savedAmount',
      key: 'savedAmount',
      sorter: (a, b) => compareNumber(a.savedAmount, b.savedAmount),
      sortOrder: sortOrderForColumn(sort, 'savedAmount'),
      render: (t: string) => (
        <Tag color="green">{formatBRL(t)}</Tag>
      ),
    },
    {
      title: 'Data',
      dataIndex: 'date',
      key: 'date',
      width: 110,
      sorter: (a, b) => compareDate(a.date, b.date),
      sortOrder: sortOrderForColumn(sort, 'date'),
      render: (d: string) =>
        dayjs(d).isValid() ? dayjs(d).format('DD/MM/YYYY') : d,
    },
    {
      title: 'Descrição',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      sorter: (a, b) => compareText(a.description, b.description),
      sortOrder: sortOrderForColumn(sort, 'description'),
      render: (t: string | null) => t || '—',
    },
  ];

  if (isMaster) {
    columns.push({
      title: 'Ações',
      key: 'act',
      width: 120,
      render: (_, r) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(r)}
          />
          <Popconfirm
            title="Excluir este registro de economia?"
            onConfirm={() =>
              detachPromise(
                (async () => {
                  await deleteSavingsEntry(r.id);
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

  const emptyList = (
    <AppEmpty
      description="Nenhuma economia registrada."
      actionLabel={isMaster ? 'Nova economia' : undefined}
      onAction={isMaster ? openCreate : undefined}
    />
  );

  return (
    <div>
      <PageHeader
        title="Economias e vantagens"
        description={
          isMaster
            ? 'Registre descontos e vantagens negociadas. O gráfico no dashboard mostra a evolução mensal.'
            : 'Registros cadastrados pelo gestor. O gráfico no dashboard mostra a evolução mensal.'
        }
        extra={
          isMaster ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Nova economia
            </Button>
          ) : undefined
        }
      />
      {isMobile ? (
        <MobileCardList
          items={rows}
          loading={loading}
          pageSize={20}
          rowKey={(r) => r.id}
          empty={emptyList}
          renderItem={(r) => (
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
                    {dayjs(r.date).isValid()
                      ? dayjs(r.date).format('DD/MM/YYYY')
                      : r.date}
                  </Typography.Text>
                </div>
                <Tag color="green" style={{ marginInlineEnd: 0, flexShrink: 0 }}>
                  {formatBRL(r.savedAmount)}
                </Tag>
              </div>

              <Typography.Text
                type="secondary"
                style={{ fontSize: 13, display: 'block', marginTop: 10 }}
              >
                Referência {formatBRL(r.referenceAmount)} · pago{' '}
                {formatBRL(r.paidAmount)}
              </Typography.Text>
              {r.description ? (
                <Typography.Paragraph
                  type="secondary"
                  style={{ fontSize: 12, margin: '6px 0 0' }}
                  ellipsis={{ rows: 2 }}
                >
                  {r.description}
                </Typography.Paragraph>
              ) : null}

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
                    title="Excluir este registro de economia?"
                    onConfirm={() =>
                      detachPromise(
                        (async () => {
                          await deleteSavingsEntry(r.id);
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
          )}
        />
      ) : (
        <Card>
          <Table
            rowKey="id"
            loading={loading}
            dataSource={rows}
            columns={columns}
            size="middle"
            scroll={{ x: 'max-content' }}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} item(s)`,
            }}
            onChange={onTableSortChange<SavingsEntry>(setSort)}
            locale={{ emptyText: emptyList }}
          />
        </Card>
      )}
      <Modal
        open={modalOpen}
        title={editingId ? 'Editar economia' : 'Nova economia'}
        onCancel={() => setModalOpen(false)}
        onOk={onOk}
        destroyOnClose
        width={520}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="title"
            label="Título"
            rules={[{ required: true, message: 'Informe um título' }]}
          >
            <Input placeholder="Ex.: Colchão — compra com desconto" />
          </Form.Item>
          <Form.Item
            name="referenceAmount"
            label="Valor de referência (preço cheio / sem desconto)"
            rules={[{ required: true, message: 'Informe o valor' }]}
          >
            <MoneyInput placement="after" />
          </Form.Item>
          <Form.Item
            name="paidAmount"
            label="Valor pago"
            rules={[{ required: true, message: 'Informe o valor pago' }]}
          >
            <MoneyInput placement="after" />
          </Form.Item>
          <Form.Item
            name="date"
            label="Data"
            rules={[{ required: true, message: 'Escolha a data' }]}
          >
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="description" label="Descrição (opcional)">
            <Input.TextArea rows={3} placeholder="Detalhes da negociação…" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
