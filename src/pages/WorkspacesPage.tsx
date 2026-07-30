import {
  Button,
  Card,
  Input,
  List,
  Space,
  Tag,
} from 'antd';
import { PlusOutlined, RightOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { App } from 'antd';
import { fetchWorkspaces } from '../services/financeApi';
import type { Workspace } from '../types';
import { useAuthStore } from '../store/authStore';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';

export function WorkspacesPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const setActiveWorkspace = useAuthStore((s) => s.setActiveWorkspace);
  const [list, setList] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let ok = true;
    fetchWorkspaces()
      .then((data) => ok && setList(data))
      .catch(() => {
        /* interceptor */
      })
      .finally(() => ok && setLoading(false));
    return () => {
      ok = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((w) => w.name.toLowerCase().includes(q));
  }, [list, search]);

  const useWorkspace = (id: string) => {
    setActiveWorkspace(id);
    message.success('Espaço ativo selecionado');
  };

  return (
    <div>
      <PageHeader
        title="Espaços de gestão"
        description="Crie um espaço por negócio ou filial e escolha-o no topo para lançar dados."
        extra={
          <Link to="/workspaces/create">
            <Button type="primary" icon={<PlusOutlined />}>
              Novo espaço
            </Button>
          </Link>
        }
        below={
          list.length > 0 ? (
            <Input.Search
              allowClear
              placeholder="Buscar por nome…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: 360 }}
            />
          ) : undefined
        }
      />
      <Card loading={loading}>
        <List
          dataSource={filtered}
          locale={{
            emptyText: (
              <AppEmpty
                filtered={!!search.trim() && list.length > 0}
                description={
                  search.trim() && list.length > 0
                    ? 'Nenhum espaço com esse nome.'
                    : 'Nenhum espaço criado ainda.'
                }
                onClearFilters={
                  search.trim() && list.length > 0
                    ? () => setSearch('')
                    : undefined
                }
                actionLabel={!search.trim() ? 'Novo espaço' : undefined}
                onAction={
                  !search.trim()
                    ? () => navigate('/workspaces/create')
                    : undefined
                }
              />
            ),
          }}
          renderItem={(w) => (
            <List.Item
              actions={[
                w.id !== activeWorkspaceId ? (
                  <Button
                    key="use"
                    size="small"
                    onClick={() => useWorkspace(w.id)}
                  >
                    Usar
                  </Button>
                ) : null,
                <Button
                  key="open"
                  type="primary"
                  size="small"
                  onClick={() => navigate(`/workspaces/${w.id}`)}
                >
                  Abrir <RightOutlined />
                </Button>,
              ].filter(Boolean)}
            >
              <List.Item.Meta
                title={
                  <Space wrap>
                    <span>{w.name}</span>
                    {w.id === activeWorkspaceId ? (
                      <Tag color="success">Ativo</Tag>
                    ) : null}
                  </Space>
                }
                description={
                  <Space>
                    <Tag color="blue">{w.businessType}</Tag>
                    <span style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                      {new Date(w.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>
    </div>
  );
}
