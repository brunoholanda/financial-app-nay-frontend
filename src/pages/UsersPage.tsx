import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useAuthStore } from '../store/authStore';
import {
  fetchWorkspaceUsers,
  createClientUser,
  setClientUserActive,
} from '../services/financeApi';
import { App } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { PlusOutlined, TeamOutlined } from '@ant-design/icons';
import { detachPromise } from '../utils/detachPromise';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MobileCardList } from '../components/MobileCardList';
import { useIsMobile } from '../hooks/useIsMobile';
import {
  USER_SORT_FIELDS,
  compareBool,
  compareText,
  onTableSortChange,
  sanitizeListSort,
  sortOrderForColumn,
  type TableSortState,
} from '../utils/tableSort';

interface Row {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
}

export function UsersPage() {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<TableSortState | undefined>();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<{
    name: string;
    email: string;
    password: string;
  }>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchWorkspaceUsers(
        sanitizeListSort(sort, USER_SORT_FIELDS),
      );
      setRows(
        data.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          isActive: u.isActive ?? true,
        })),
      );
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
    form.resetFields();
    setOpen(true);
  };

  const onCreate = async () => {
    const v = await form.validateFields();
    if (!activeWorkspaceId) return;
    await createClientUser({
      name: v.name.trim(),
      email: v.email.trim(),
      password: v.password,
      workspaceId: activeWorkspaceId,
    });
    message.success('Usuário criado');
    setOpen(false);
    form.resetFields();
    await load();
  };

  const emptyList = (
    <AppEmpty
      description="Sem usuários cliente neste espaço."
      actionLabel="Novo cliente"
      onAction={openCreate}
    />
  );

  const toggleActiveButton = (r: Row) => (
    <Popconfirm
      title={
        r.isActive
          ? 'Inativar este usuário? Ele deixará de conseguir entrar no sistema.'
          : 'Reativar este usuário?'
      }
      okText={r.isActive ? 'Inativar' : 'Reativar'}
      cancelText="Cancelar"
      okButtonProps={r.isActive ? { danger: true } : undefined}
      onConfirm={() =>
        detachPromise(
          (async () => {
            await setClientUserActive(r.id, !r.isActive);
            message.success(
              r.isActive ? 'Usuário inativado.' : 'Usuário reativado.',
            );
            await load();
          })(),
        )
      }
    >
      <Button
        size="small"
        type={r.isActive ? 'default' : 'primary'}
        danger={r.isActive}
      >
        {r.isActive ? 'Inativar' : 'Reativar'}
      </Button>
    </Popconfirm>
  );

  const columns: ColumnsType<Row> = [
    {
      title: 'Nome',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => compareText(a.name, b.name),
      sortOrder: sortOrderForColumn(sort, 'name'),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      sorter: (a, b) => compareText(a.email, b.email),
      sortOrder: sortOrderForColumn(sort, 'email'),
    },
    {
      title: 'Perfil',
      key: 'role',
      sorter: () => 0,
      sortOrder: sortOrderForColumn(sort, 'role'),
      render: () => <Tag color="geekblue">Cliente (leitura)</Tag>,
    },
    {
      title: 'Situação',
      key: 'isActive',
      width: 120,
      sorter: (a, b) => compareBool(a.isActive, b.isActive),
      sortOrder: sortOrderForColumn(sort, 'isActive'),
      render: (_, r) =>
        r.isActive ? (
          <Tag color="success">Ativo</Tag>
        ) : (
          <Tag color="default">Inativo</Tag>
        ),
    },
    {
      title: 'Ações',
      key: 'act',
      width: 200,
      render: (_, r) => toggleActiveButton(r),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Usuários do espaço atual"
        description={
          <>
            <TeamOutlined /> Usuários cliente (somente leitura) vinculados ao
            espaço de gestão ativo. Troque o espaço no topo para gerenciar outro
            contexto.
          </>
        }
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Novo cliente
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
            <Card size="small" styles={{ body: { padding: 14 } }}>
              <Typography.Text strong style={{ display: 'block' }}>
                {r.name}
              </Typography.Text>
              <Typography.Text
                type="secondary"
                style={{
                  fontSize: 13,
                  display: 'block',
                  overflowWrap: 'anywhere',
                }}
              >
                {r.email}
              </Typography.Text>
              <Space size={4} wrap style={{ marginTop: 8 }}>
                <Tag color="geekblue">Cliente (leitura)</Tag>
                {r.isActive ? (
                  <Tag color="success">Ativo</Tag>
                ) : (
                  <Tag color="default">Inativo</Tag>
                )}
              </Space>
              <div style={{ marginTop: 12 }}>{toggleActiveButton(r)}</div>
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
            onChange={onTableSortChange<Row>(setSort)}
            locale={{ emptyText: emptyList }}
          />
        </Card>
      )}

      <Modal
        open={open}
        title="Criar login de cliente"
        onCancel={() => setOpen(false)}
        onOk={onCreate}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Nome" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true }, { type: 'email' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Senha"
            rules={[{ required: true }, { min: 6 }]}
          >
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
