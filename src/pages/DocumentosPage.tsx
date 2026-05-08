import {
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Typography,
  Upload,
  Popconfirm,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAuthStore } from '../store/authStore';
import type { WorkspaceDocument, WorkspaceDocumentKind } from '../types';
import {
  WORKSPACE_DOCUMENT_ALLOWED_EXT,
  WORKSPACE_DOCUMENT_KIND_LABELS,
  WORKSPACE_DOCUMENT_MAX_BYTES,
} from '../types';
import {
  deleteWorkspaceDocument,
  downloadWorkspaceDocumentFile,
  fetchWorkspaceDocuments,
  updateWorkspaceDocument,
  uploadWorkspaceDocument,
} from '../services/financeApi';
import { detachPromise } from '../utils/detachPromise';

function fileExt(name: string): string {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i).toLowerCase() : '';
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

const KIND_OPTIONS = (
  Object.keys(WORKSPACE_DOCUMENT_KIND_LABELS) as WorkspaceDocumentKind[]
).map((k) => ({
  value: k,
  label: WORKSPACE_DOCUMENT_KIND_LABELS[k],
}));

interface UploadForm {
  kind: WorkspaceDocumentKind;
  description?: string;
}

interface EditForm {
  kind: WorkspaceDocumentKind;
  description?: string;
}

export function DocumentosPage() {
  const { message } = App.useApp();
  const isMaster = useAuthStore((s) => s.user?.role === 'MASTER');

  const [rows, setRows] = useState<WorkspaceDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<WorkspaceDocument | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadForm] = Form.useForm<UploadForm>();
  const [editForm] = Form.useForm<EditForm>();

  const extHint = useMemo(
    () =>
      WORKSPACE_DOCUMENT_ALLOWED_EXT.join(', ') +
      ` · máx. ${WORKSPACE_DOCUMENT_MAX_BYTES / (1024 * 1024)} MB`,
    [],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchWorkspaceDocuments());
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

  const openUpload = () => {
    setPendingFile(null);
    uploadForm.resetFields();
    uploadForm.setFieldValue('kind', 'DOCUMENTOS_DIVERSOS');
    setUploadOpen(true);
  };

  const validateFile = (file: File): boolean => {
    const ext = fileExt(file.name);
    if (
      !(WORKSPACE_DOCUMENT_ALLOWED_EXT as readonly string[]).includes(ext)
    ) {
      message.error(
        `Extensão não permitida (${ext || 'sem extensão'}). Permitidos: ${extHint}`,
      );
      return false;
    }
    if (file.size > WORKSPACE_DOCUMENT_MAX_BYTES) {
      message.error('O arquivo excede 5 MB.');
      return false;
    }
    return true;
  };

  const onUploadOk = async () => {
    await uploadForm.validateFields();
    if (!pendingFile) {
      message.error('Selecione um arquivo.');
      return;
    }
    const v = uploadForm.getFieldsValue();
    await uploadWorkspaceDocument({
      file: pendingFile,
      kind: v.kind,
      description: v.description,
    });
    message.success('Documento enviado');
    setUploadOpen(false);
    setPendingFile(null);
    detachPromise(load());
  };

  const openEdit = (r: WorkspaceDocument) => {
    setEditing(r);
    editForm.setFieldsValue({
      kind: r.kind,
      description: r.description ?? undefined,
    });
    setEditOpen(true);
  };

  const onEditOk = async () => {
    const v = await editForm.validateFields();
    if (!editing) return;
    await updateWorkspaceDocument(editing.id, {
      kind: v.kind,
      description: v.description?.trim() ? v.description.trim() : null,
    });
    message.success('Documento atualizado');
    setEditOpen(false);
    setEditing(null);
    detachPromise(load());
  };

  const onDownload = (r: WorkspaceDocument) => {
    detachPromise(
      downloadWorkspaceDocumentFile(r.id, r.originalFileName).catch(
        () => undefined,
      ),
    );
  };

  const columns: ColumnsType<WorkspaceDocument> = [
    {
      title: 'Tipo',
      dataIndex: 'kind',
      key: 'kind',
      width: 220,
      render: (k: WorkspaceDocumentKind) =>
        WORKSPACE_DOCUMENT_KIND_LABELS[k] ?? k,
    },
    {
      title: 'Descrição',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (t: string | null) => t || '—',
    },
    {
      title: 'Arquivo',
      dataIndex: 'originalFileName',
      key: 'file',
      ellipsis: true,
    },
    {
      title: 'Tamanho',
      dataIndex: 'sizeBytes',
      key: 'size',
      width: 100,
      render: (n: number) => formatBytes(n),
    },
    {
      title: 'Incluído em',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (d: string) =>
        dayjs(d).isValid() ? dayjs(d).format('DD/MM/YYYY HH:mm') : d,
    },
    {
      title: 'Ações',
      key: 'act',
      width: isMaster ? 200 : 100,
      fixed: 'right',
      render: (_, r) => (
        <Space wrap>
          <Button
            type="link"
            size="small"
            icon={<DownloadOutlined />}
            onClick={() => onDownload(r)}
          >
            Baixar
          </Button>
          {isMaster && (
            <>
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                onClick={() => openEdit(r)}
              />
              <Popconfirm
                title="Excluir este documento?"
                description="O arquivo será removido do servidor."
                onConfirm={() =>
                  detachPromise(
                    (async () => {
                      await deleteWorkspaceDocument(r.id);
                      message.success('Removido');
                      await load();
                    })(),
                  )
                }
              >
                <Button type="link" danger size="small" icon={<DeleteOutlined />} />
              </Popconfirm>
            </>
          )}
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
          flexWrap: 'wrap',
        }}
      >
        <Typography.Title level={4} style={{ margin: 0 }}>
          Documentos
        </Typography.Title>
        {isMaster && (
          <Button type="primary" icon={<PlusOutlined />} onClick={openUpload}>
            Novo documento
          </Button>
        )}
      </Space>
      <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
        Arquivos até 5 MB: PDF, ZIP, RAR, Office (DOC, DOCX, XLS, XLSX…), imagens e
        outros formatos listados na janela de envio. O gestor pode enviar; todos do
        espaço podem baixar.
      </Typography.Paragraph>

      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'Nenhum documento neste espaço.' }}
        />
      </Card>

      <Modal
        open={uploadOpen}
        title="Enviar documento"
        onCancel={() => {
          setUploadOpen(false);
          setPendingFile(null);
        }}
        onOk={onUploadOk}
        okText="Enviar"
        destroyOnClose
        width={560}
      >
        <Form form={uploadForm} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item
            name="kind"
            label="Tipo de documento"
            rules={[{ required: true }]}
          >
            <Select options={KIND_OPTIONS} showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="description" label="Descrição / observação">
            <Input.TextArea rows={3} placeholder="Opcional — ex.: referência do contrato" />
          </Form.Item>
          <Form.Item label="Arquivo" required>
            <Upload
              maxCount={1}
              beforeUpload={(file) => {
                if (!validateFile(file)) {
                  return Upload.LIST_IGNORE;
                }
                setPendingFile(file);
                return false;
              }}
              onRemove={() => setPendingFile(null)}
              fileList={
                pendingFile
                  ? [
                      {
                        uid: '-1',
                        name: pendingFile.name,
                        status: 'done',
                      },
                    ]
                  : []
              }
            >
              <Button icon={<UploadOutlined />}>Escolher arquivo</Button>
            </Upload>
            <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
              {extHint}
            </Typography.Text>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={editOpen}
        title="Editar metadados"
        onCancel={() => {
          setEditOpen(false);
          setEditing(null);
        }}
        onOk={onEditOk}
        destroyOnClose
        width={480}
      >
        <Form form={editForm} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item name="kind" label="Tipo de documento" rules={[{ required: true }]}>
            <Select options={KIND_OPTIONS} showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="description" label="Descrição / observação">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Para trocar o arquivo, exclua e envie novamente.
          </Typography.Text>
        </Form>
      </Modal>
    </div>
  );
}
