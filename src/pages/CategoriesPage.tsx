import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Typography,
  Tag,
  Popconfirm,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { LedgerType } from '../types';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '../services/financeApi';
import { App } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import {
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { detachPromise } from '../utils/detachPromise';

interface CatForm {
  name: string;
  type: LedgerType;
}

export function CategoriesPage() {
  const { message } = App.useApp();
  const [rows, setRows] = useState<Awaited<ReturnType<typeof fetchCategories>>>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm<CatForm>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchCategories());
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
    form.setFieldValue('type', 'EXPENSE');
    setModalOpen(true);
  };

  const openEdit = (r: (typeof rows)[number]) => {
    setEditingId(r.id);
    form.setFieldsValue({ name: r.name, type: r.type });
    setModalOpen(true);
  };

  const onOk = async () => {
    const v = await form.validateFields();
    if (editingId) {
      await updateCategory(editingId, { name: v.name.trim(), type: v.type });
      message.success('Categoria atualizada');
    } else {
      await createCategory({ name: v.name.trim(), type: v.type });
      message.success('Categoria criada');
    }
    setModalOpen(false);
    detachPromise(load());
  };

  const columns: ColumnsType<(typeof rows)[number]> = [
    { title: 'Nome', dataIndex: 'name', key: 'name' },
    {
      title: 'Tipo',
      dataIndex: 'type',
      key: 'type',
      render: (t: LedgerType) => (
        <Tag color={t === 'INCOME' ? 'green' : 'red'}>
          {t === 'INCOME' ? 'Receita' : 'Despesa'}
        </Tag>
      ),
    },
    {
      title: 'Ações',
      key: 'act',
      render: (_, r) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(r)}
          />
          <Popconfirm
            title="Excluir categoria?"
            description="Precisa estar sem lançamentos vinculados."
            onConfirm={() =>
              detachPromise(
                (async () => {
                  await deleteCategory(r.id);
                  message.success('Removida');
                  await load();
                })(),
              )
            }
          >
            <Button type="link" danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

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
          Categorias
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Nova categoria
        </Button>
      </Space>
      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          locale={{
            emptyText: 'Nenhuma categoria cadastrada.',
          }}
        />
      </Card>
      <Modal
        open={modalOpen}
        title={editingId ? 'Editar categoria' : 'Nova categoria'}
        onCancel={() => setModalOpen(false)}
        onOk={onOk}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Nome" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="Tipo" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'INCOME', label: 'Receita' },
                { value: 'EXPENSE', label: 'Despesa' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
