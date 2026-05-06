import {
  Button,
  Card,
  List,
  Space,
  Tag,
  Typography,
} from 'antd';
import { PlusOutlined, RightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { fetchWorkspaces } from '../services/financeApi';
import type { Workspace } from '../types';

export function WorkspacesPage() {
  const [list, setList] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div>
      <Space
        align="start"
        style={{
          width: '100%',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <div>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Espaços de gestão
          </Typography.Title>
          <Typography.Text type="secondary">
            Crie um espaço por negócio ou filial e escolha-o no topo para lançar dados.
          </Typography.Text>
        </div>
        <Link to="/workspaces/create">
          <Button type="primary" icon={<PlusOutlined />}>
            Novo espaço
          </Button>
        </Link>
      </Space>
      <Card loading={loading}>
        <List
          dataSource={list}
          locale={{ emptyText: 'Nenhum espaço criado ainda.' }}
          renderItem={(w) => (
            <List.Item
              actions={[
                <Link key="open" to={`/workspaces/${w.id}`}>
                  Abrir <RightOutlined />
                </Link>,
              ]}
            >
              <List.Item.Meta
                title={w.name}
                description={
                  <Space>
                    <Tag color="blue">{w.businessType}</Tag>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {new Date(w.createdAt).toLocaleDateString('pt-BR')}
                    </Typography.Text>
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
