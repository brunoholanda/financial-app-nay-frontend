import {
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Space,
  Table,
  Typography,
  Tag,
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
  const role = useAuthStore((s) => s.user?.role);
  const isMaster = role === 'MASTER';

  const [rows, setRows] = useState<SavingsEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm<SavingFormValues>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchSavingsEntries());
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, []);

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
    { title: 'Título', dataIndex: 'title', key: 'title', width: 200 },
    {
      title: 'Referência',
      dataIndex: 'referenceAmount',
      key: 'ref',
      render: (t: string) => formatBRL(t),
    },
    {
      title: 'Pago',
      dataIndex: 'paidAmount',
      key: 'paid',
      render: (t: string) => formatBRL(t),
    },
    {
      title: 'Economizado',
      dataIndex: 'savedAmount',
      key: 'saved',
      render: (t: string) => (
        <Tag color="green">{formatBRL(t)}</Tag>
      ),
    },
    {
      title: 'Data',
      dataIndex: 'date',
      key: 'date',
      width: 110,
      render: (d: string) =>
        dayjs(d).isValid() ? dayjs(d).format('DD/MM/YYYY') : d,
    },
    {
      title: 'Descrição',
      dataIndex: 'description',
      key: 'desc',
      ellipsis: true,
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

  return (
    <div>
      <Space
        style={{
          width: '100%',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <Typography.Title level={4} style={{ margin: 0 }}>
          Economias e vantagens
        </Typography.Title>
        {isMaster && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Nova economia
          </Button>
        )}
      </Space>
      {!isMaster && (
        <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
          Registros cadastrados pelo gestor. O gráfico no dashboard mostra a
          evolução mensal.
        </Typography.Paragraph>
      )}
      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: 'Nenhuma economia registrada.',
          }}
        />
      </Card>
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
            <InputNumber
              min={0}
              step={0.01}
              precision={2}
              style={{ width: '100%' }}
              addonAfter="R$"
            />
          </Form.Item>
          <Form.Item
            name="paidAmount"
            label="Valor pago"
            rules={[{ required: true, message: 'Informe o valor pago' }]}
          >
            <InputNumber
              min={0}
              step={0.01}
              precision={2}
              style={{ width: '100%' }}
              addonAfter="R$"
            />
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
