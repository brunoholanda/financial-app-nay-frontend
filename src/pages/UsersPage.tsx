import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Typography,
  Tag,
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
import { TeamOutlined } from '@ant-design/icons';
import { detachPromise } from '../utils/detachPromise';

interface Row {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
}

export function UsersPage() {
  const { message } = App.useApp();
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<{
    name: string;
    email: string;
    password: string;
  }>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchWorkspaceUsers();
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
  }, []);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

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

  const columns: ColumnsType<Row> = [
    { title: 'Nome', dataIndex: 'name', key: 'name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    {
      title: 'Perfil',
      key: 'role',
      render: () => <Tag color="geekblue">Cliente (leitura)</Tag>,
    },
    {
      title: 'Situação',
      key: 'sit',
      width: 120,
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
      render: (_, r) => (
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
          <Button size="small" type={r.isActive ? 'default' : 'primary'} danger={r.isActive}>
            {r.isActive ? 'Inativar' : 'Reativar'}
          </Button>
        </Popconfirm>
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
          flexWrap: 'wrap',
        }}
      >
        <Typography.Title level={4} style={{ margin: 0 }}>
          Usuários do espaço atual
          <Typography.Text type="secondary" style={{ marginLeft: 8 }}>
            <TeamOutlined /> somente cliente (USER)
          </Typography.Text>
        </Typography.Title>
        <Button type="primary" onClick={() => setOpen(true)}>
          Novo cliente
        </Button>
      </Space>
      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: 'Sem usuários cliente neste espaço.',
          }}
        />
      </Card>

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
