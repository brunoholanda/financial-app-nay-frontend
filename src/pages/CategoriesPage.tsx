import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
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
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MobileCardList } from '../components/MobileCardList';
import { useIsMobile } from '../hooks/useIsMobile';
import { Typography } from 'antd';
import {
  CATEGORY_SORT_FIELDS,
  compareText,
  onTableSortChange,
  sanitizeListSort,
  sortOrderForColumn,
  type TableSortState,
} from '../utils/tableSort';

interface CatForm {
  name: string;
  type: LedgerType;
}

export function CategoriesPage() {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const [rows, setRows] = useState<Awaited<ReturnType<typeof fetchCategories>>>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<TableSortState | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm<CatForm>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchCategories(sanitizeListSort(sort, CATEGORY_SORT_FIELDS)));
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
    {
      title: 'Nome',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => compareText(a.name, b.name),
      sortOrder: sortOrderForColumn(sort, 'name'),
    },
    {
      title: 'Tipo',
      dataIndex: 'type',
      key: 'type',
      sorter: (a, b) => compareText(a.type, b.type),
      sortOrder: sortOrderForColumn(sort, 'type'),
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

  const emptyList = (
    <AppEmpty
      description="Nenhuma categoria cadastrada."
      actionLabel="Nova categoria"
      onAction={openCreate}
    />
  );

  const confirmDelete = (id: string) =>
    detachPromise(
      (async () => {
        await deleteCategory(id);
        message.success('Removida');
        await load();
      })(),
    );

  return (
    <div>
      <PageHeader
        title="Categorias"
        description="Organize receitas e despesas do espaço ativo."
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Nova categoria
          </Button>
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
            <Card size="small" styles={{ body: { padding: 12 } }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <Typography.Text
                    strong
                    style={{ display: 'block', overflowWrap: 'anywhere' }}
                  >
                    {r.name}
                  </Typography.Text>
                  <Tag
                    color={r.type === 'INCOME' ? 'green' : 'red'}
                    style={{ marginTop: 6, marginInlineEnd: 0 }}
                  >
                    {r.type === 'INCOME' ? 'Receita' : 'Despesa'}
                  </Tag>
                </div>
                <Space size={4} style={{ flexShrink: 0 }}>
                  <Button
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => openEdit(r)}
                    aria-label="Editar categoria"
                  />
                  <Popconfirm
                    title="Excluir categoria?"
                    description="Precisa estar sem lançamentos vinculados."
                    onConfirm={() => confirmDelete(r.id)}
                  >
                    <Button
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label="Excluir categoria"
                    />
                  </Popconfirm>
                </Space>
              </div>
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
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} item(s)`,
            }}
            onChange={onTableSortChange(setSort)}
            locale={{ emptyText: emptyList }}
          />
        </Card>
      )}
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
