import {
  Alert,
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  Upload,
  Popconfirm,
} from 'antd';
import type { Dayjs } from 'dayjs';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftOutlined,
  BankOutlined,
  CrownOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
  UploadOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAuthStore } from '../store/authStore';
import type {
  DocumentQuota,
  WorkspaceDocument,
  WorkspaceDocumentKind,
  WorkspaceDocumentScope,
} from '../types';
import {
  DOCUMENT_SCOPE_LABELS,
  WORKSPACE_DOCUMENT_ALLOWED_EXT,
  WORKSPACE_DOCUMENT_KIND_LABELS,
  WORKSPACE_DOCUMENT_MAX_BYTES,
} from '../types';
import {
  deleteWorkspaceDocument,
  downloadWorkspaceDocumentFile,
  fetchDocumentQuota,
  fetchWorkspaceDocuments,
  updateWorkspaceDocument,
  uploadWorkspaceDocument,
} from '../services/financeApi';
import { detachPromise } from '../utils/detachPromise';
import {
  documentQuotaFromError,
  isDocumentLimitError,
} from '../utils/apiError';
import { PageHeader } from '../components/PageHeader';
import { UpgradePremiumModal } from '../components/UpgradePremiumModal';
import { AppEmpty } from '../components/AppEmpty';
import { MobileCardList } from '../components/MobileCardList';
import { useIsMobile } from '../hooks/useIsMobile';
import {
  DOCUMENT_SORT_FIELDS,
  compareDate,
  compareNumber,
  compareText,
  onTableSortChange,
  sanitizeListSort,
  sortOrderForColumn,
  type TableSortState,
} from '../utils/tableSort';

const { RangePicker } = DatePicker;

const DOCUMENTOS_SCOPE_KEY = 'financeiro.documentos.scope';

function readStoredScope(): WorkspaceDocumentScope | null {
  try {
    const v = localStorage.getItem(DOCUMENTOS_SCOPE_KEY);
    if (v === 'PF' || v === 'PJ') return v;
  } catch {
    /* ignore */
  }
  return null;
}

function persistScope(scope: WorkspaceDocumentScope | null) {
  try {
    if (scope) localStorage.setItem(DOCUMENTOS_SCOPE_KEY, scope);
    else localStorage.removeItem(DOCUMENTOS_SCOPE_KEY);
  } catch {
    /* ignore */
  }
}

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

const SCOPE_OPTIONS: { value: WorkspaceDocumentScope; label: string }[] = [
  { value: 'PF', label: DOCUMENT_SCOPE_LABELS.PF },
  { value: 'PJ', label: DOCUMENT_SCOPE_LABELS.PJ },
];

interface UploadForm {
  kind: WorkspaceDocumentKind;
  description?: string;
}

interface EditForm {
  kind: WorkspaceDocumentKind;
  personScope: WorkspaceDocumentScope;
  description?: string;
}

export function DocumentosPage() {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const isMaster = useAuthStore((s) => s.user?.role === 'MASTER');

  const [selectedScope, setSelectedScope] =
    useState<WorkspaceDocumentScope | null>(() => readStoredScope());

  const selectScope = (scope: WorkspaceDocumentScope | null) => {
    setSelectedScope(scope);
    if (scope) persistScope(scope);
  };

  const [filterKind, setFilterKind] = useState<
    WorkspaceDocumentKind | undefined
  >();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [dateRange, setDateRange] = useState<
    [Dayjs | null, Dayjs | null] | null
  >(null);

  const [rows, setRows] = useState<WorkspaceDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<TableSortState | undefined>();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<WorkspaceDocument | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [quota, setQuota] = useState<DocumentQuota | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [uploadForm] = Form.useForm<UploadForm>();
  const [editForm] = Form.useForm<EditForm>();

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(searchInput.trim()), 380);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const extHint = useMemo(
    () =>
      WORKSPACE_DOCUMENT_ALLOWED_EXT.join(', ') +
      ` · máx. ${WORKSPACE_DOCUMENT_MAX_BYTES / (1024 * 1024)} MB`,
    [],
  );

  const load = useCallback(async () => {
    if (!selectedScope) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      setRows(
        await fetchWorkspaceDocuments({
          scope: selectedScope,
          kind: filterKind,
          q: debouncedQ || undefined,
          createdFrom: dateRange?.[0]?.format('YYYY-MM-DD'),
          createdTo: dateRange?.[1]?.format('YYYY-MM-DD'),
          ...sanitizeListSort(sort, DOCUMENT_SORT_FIELDS),
        }),
      );
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, [selectedScope, filterKind, debouncedQ, dateRange, sort]);

  useEffect(() => {
    detachPromise(load());
  }, [load]);

  const loadQuota = useCallback(async () => {
    try {
      setQuota(await fetchDocumentQuota());
    } catch {
      /* interceptor */
    }
  }, []);

  useEffect(() => {
    detachPromise(loadQuota());
  }, [loadQuota]);

  const clearFilters = () => {
    setFilterKind(undefined);
    setSearchInput('');
    setDebouncedQ('');
    setDateRange(null);
  };

  const openUpload = () => {
    if (!selectedScope) return;
    // Cota esgotada: em vez do formulário, oferece o upgrade.
    if (quota?.limitReached) {
      setUpgradeOpen(true);
      return;
    }
    setPendingFile(null);
    uploadForm.resetFields();
    uploadForm.setFieldValue('kind', 'DOCUMENTOS_DIVERSOS');
    setUploadOpen(true);
  };

  const validateFile = (file: File): boolean => {
    const ext = fileExt(file.name);
    if (!(WORKSPACE_DOCUMENT_ALLOWED_EXT as readonly string[]).includes(ext)) {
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
    if (!selectedScope) return;
    await uploadForm.validateFields();
    if (!pendingFile) {
      message.error('Selecione um arquivo.');
      return;
    }
    const v = uploadForm.getFieldsValue();
    try {
      await uploadWorkspaceDocument({
        file: pendingFile,
        kind: v.kind,
        personScope: selectedScope,
        description: v.description,
      });
    } catch (err) {
      // Limite do plano: o convite ao upgrade substitui a mensagem de erro.
      if (isDocumentLimitError(err)) {
        setQuota(documentQuotaFromError(err) ?? quota);
        setUploadOpen(false);
        setUpgradeOpen(true);
        return;
      }
      throw err;
    }
    message.success('Documento enviado');
    setUploadOpen(false);
    setPendingFile(null);
    detachPromise(load());
    detachPromise(loadQuota());
  };

  const openEdit = (r: WorkspaceDocument) => {
    setEditing(r);
    editForm.setFieldsValue({
      kind: r.kind,
      personScope: r.personScope,
      description: r.description ?? undefined,
    });
    setEditOpen(true);
  };

  const onEditOk = async () => {
    const v = await editForm.validateFields();
    if (!editing) return;
    await updateWorkspaceDocument(editing.id, {
      kind: v.kind,
      personScope: v.personScope,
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

  const onRemove = useCallback(
    (id: string) =>
      detachPromise(
        (async () => {
          await deleteWorkspaceDocument(id);
          message.success('Removido');
          await load();
          await loadQuota();
        })(),
      ),
    [load, loadQuota, message],
  );

  const columns: ColumnsType<WorkspaceDocument> = useMemo(
    () => [
      {
        title: 'Tipo',
        dataIndex: 'kind',
        key: 'kind',
        width: 220,
        sorter: (a, b) =>
          compareText(
            WORKSPACE_DOCUMENT_KIND_LABELS[a.kind] ?? a.kind,
            WORKSPACE_DOCUMENT_KIND_LABELS[b.kind] ?? b.kind,
          ),
        sortOrder: sortOrderForColumn(sort, 'kind'),
        render: (k: WorkspaceDocumentKind) =>
          WORKSPACE_DOCUMENT_KIND_LABELS[k] ?? k,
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
      {
        title: 'Arquivo',
        dataIndex: 'originalFileName',
        key: 'originalFileName',
        ellipsis: true,
        sorter: (a, b) => compareText(a.originalFileName, b.originalFileName),
        sortOrder: sortOrderForColumn(sort, 'originalFileName'),
      },
      {
        title: 'Tamanho',
        dataIndex: 'sizeBytes',
        key: 'sizeBytes',
        width: 100,
        sorter: (a, b) => compareNumber(a.sizeBytes, b.sizeBytes),
        sortOrder: sortOrderForColumn(sort, 'sizeBytes'),
        render: (n: number) => formatBytes(n),
      },
      {
        title: 'Incluído em',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 160,
        sorter: (a, b) => compareDate(a.createdAt, b.createdAt),
        sortOrder: sortOrderForColumn(sort, 'createdAt'),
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
                  onConfirm={() => onRemove(r.id)}
                >
                  <Button
                    type="link"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                  />
                </Popconfirm>
              </>
            )}
          </Space>
        ),
      },
    ],
    [isMaster, onRemove, sort],
  );

  const filtersActive = !!(
    filterKind ||
    debouncedQ ||
    dateRange?.[0] ||
    dateRange?.[1]
  );

  const quotaTag = (() => {
    if (!quota) return null;
    if (quota.limit === null) {
      return (
        <Tooltip title="Plano Premium: envie quantos documentos precisar.">
          <Tag icon={<CrownOutlined />} color="gold">
            Documentos sem limite
          </Tag>
        </Tooltip>
      );
    }
    const color = quota.limitReached
      ? 'red'
      : (quota.remaining ?? 0) <= 2
        ? 'orange'
        : 'blue';
    return (
      <Tooltip title={`Plano padrão: até ${quota.limit} documentos na conta.`}>
        <Tag color={color}>
          {quota.used} de {quota.limit} documentos
        </Tag>
      </Tooltip>
    );
  })();

  const quotaAlert = (() => {
    if (!quota || quota.limit === null) return null;
    if (quota.limitReached) {
      return {
        type: 'warning' as const,
        message: `Você já usou os ${quota.limit} documentos do plano padrão.`,
        description:
          'Para continuar enviando arquivos, mude para o Premium e tenha documentos sem limite.',
      };
    }
    if ((quota.remaining ?? 0) <= 3) {
      return {
        type: 'info' as const,
        message: `Restam ${quota.remaining} documento(s) no plano padrão.`,
        description:
          'O Premium libera o envio sem limite quando você precisar de mais espaço.',
      };
    }
    return null;
  })();

  const emptyList = (
    <AppEmpty
      filtered={filtersActive}
      description={
        filtersActive
          ? 'Nenhum documento encontrado com os filtros atuais.'
          : 'Nenhum documento nesta área ainda.'
      }
      onClearFilters={filtersActive ? clearFilters : undefined}
      actionLabel={!filtersActive && isMaster ? 'Novo documento' : undefined}
      onAction={!filtersActive && isMaster ? openUpload : undefined}
    />
  );

  return (
    <div>
      {selectedScope === null ? (
        <>
          <PageHeader
            title="Documentos"
            description={
              <>
                Escolha se os arquivos são de <strong>pessoa física</strong> ou{' '}
                <strong>pessoa jurídica</strong> para enviar ou consultar.
              </>
            }
          />
          <Row gutter={[24, 24]}>
            <Col xs={24} md={12} lg={12}>
              <Card
                hoverable
                styles={{
                  body: {
                    minHeight: isMobile ? 140 : 200,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: isMobile ? 20 : 32,
                    cursor: 'pointer',
                  },
                }}
                onClick={() => selectScope('PF')}
              >
                <UserOutlined style={{ fontSize: isMobile ? 36 : 52 }} />
                <Typography.Title
                  level={4}
                  style={{ marginTop: 16, marginBottom: 8 }}
                >
                  Documentos PF
                </Typography.Title>
                <Typography.Text type="secondary">
                  Pessoa física — RG, CPF, CNH, comprovantes pessoais, etc.
                </Typography.Text>
              </Card>
            </Col>
            <Col xs={24} md={12} lg={12}>
              <Card
                hoverable
                styles={{
                  body: {
                    minHeight: isMobile ? 140 : 200,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: isMobile ? 20 : 32,
                    cursor: 'pointer',
                  },
                }}
                onClick={() => selectScope('PJ')}
              >
                <BankOutlined style={{ fontSize: isMobile ? 36 : 52 }} />
                <Typography.Title
                  level={4}
                  style={{ marginTop: 16, marginBottom: 8 }}
                >
                  Documentos PJ
                </Typography.Title>
                <Typography.Text type="secondary">
                  Pessoa jurídica — cartão CNPJ, contrato social, contratos
                  empresariais, etc.
                </Typography.Text>
              </Card>
            </Col>
          </Row>
        </>
      ) : (
        <>
          <PageHeader
            title={DOCUMENT_SCOPE_LABELS[selectedScope]}
            description="Arquivos até 5 MB (PDF, Office, imagens, compactados…). Filtre por tipo, texto ou período para achar documentos mais rápido."
            extra={
              <Space wrap>
                {quotaTag}
                <Button
                  icon={<ArrowLeftOutlined />}
                  onClick={() => {
                    selectScope(null);
                    clearFilters();
                  }}
                >
                  Escolher PF ou PJ
                </Button>
                {isMaster && (
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={openUpload}
                  >
                    Novo documento
                  </Button>
                )}
              </Space>
            }
          />

          {quotaAlert ? (
            <Alert
              type={quotaAlert.type}
              showIcon
              style={{ marginBottom: 16 }}
              message={quotaAlert.message}
              description={quotaAlert.description}
              action={
                isMaster ? (
                  <Button
                    size="small"
                    type="primary"
                    icon={<CrownOutlined />}
                    onClick={() => setUpgradeOpen(true)}
                  >
                    Fazer upgrade
                  </Button>
                ) : undefined
              }
            />
          ) : null}

          <Card size="small" style={{ marginBottom: 16 }}>
            <Row gutter={[12, 12]} align="middle">
              <Col xs={24} sm={12} md={6}>
                <Typography.Text
                  type="secondary"
                  style={{ display: 'block', marginBottom: 4, fontSize: 12 }}
                >
                  Tipo de documento
                </Typography.Text>
                <Select
                  allowClear
                  placeholder="Todos os tipos"
                  style={{ width: '100%' }}
                  options={KIND_OPTIONS}
                  value={filterKind}
                  onChange={setFilterKind}
                  showSearch
                  optionFilterProp="label"
                />
              </Col>
              <Col xs={24} sm={12} md={7}>
                <Typography.Text
                  type="secondary"
                  style={{ display: 'block', marginBottom: 4, fontSize: 12 }}
                >
                  Buscar (nome do arquivo ou descrição)
                </Typography.Text>
                <Input
                  allowClear
                  placeholder="Digite para filtrar…"
                  prefix={<SearchOutlined style={{ color: '#999' }} />}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </Col>
              <Col xs={24} sm={12} md={9}>
                <Typography.Text
                  type="secondary"
                  style={{ display: 'block', marginBottom: 4, fontSize: 12 }}
                >
                  Data de inclusão
                </Typography.Text>
                <RangePicker
                  style={{ width: '100%' }}
                  format="DD/MM/YYYY"
                  value={dateRange}
                  onChange={(v) => setDateRange(v)}
                  placeholder={['De', 'Até']}
                />
              </Col>
              <Col xs={24} sm={12} md={2}>
                <Typography.Text
                  type="secondary"
                  style={{ display: 'block', marginBottom: 4, fontSize: 12 }}
                >
                  &nbsp;
                </Typography.Text>
                <Button onClick={clearFilters} block>
                  Limpar
                </Button>
              </Col>
            </Row>
          </Card>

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
                    {WORKSPACE_DOCUMENT_KIND_LABELS[r.kind] ?? r.kind}
                  </Typography.Text>
                  <Typography.Text
                    style={{
                      display: 'block',
                      fontSize: 13,
                      marginTop: 4,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {r.originalFileName}
                  </Typography.Text>
                  {r.description ? (
                    <Typography.Paragraph
                      type="secondary"
                      style={{ fontSize: 12, margin: '4px 0 0' }}
                      ellipsis={{ rows: 2 }}
                    >
                      {r.description}
                    </Typography.Paragraph>
                  ) : null}
                  <Typography.Text
                    type="secondary"
                    style={{ fontSize: 12, display: 'block', marginTop: 6 }}
                  >
                    {formatBytes(r.sizeBytes)} ·{' '}
                    {dayjs(r.createdAt).isValid()
                      ? dayjs(r.createdAt).format('DD/MM/YYYY HH:mm')
                      : r.createdAt}
                  </Typography.Text>

                  <Space wrap size="small" style={{ marginTop: 12 }}>
                    <Button
                      size="small"
                      icon={<DownloadOutlined />}
                      onClick={() => onDownload(r)}
                    >
                      Baixar
                    </Button>
                    {isMaster && (
                      <>
                        <Button
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => openEdit(r)}
                        >
                          Editar
                        </Button>
                        <Popconfirm
                          title="Excluir este documento?"
                          description="O arquivo será removido do servidor."
                          onConfirm={() => onRemove(r.id)}
                        >
                          <Button size="small" danger icon={<DeleteOutlined />}>
                            Excluir
                          </Button>
                        </Popconfirm>
                      </>
                    )}
                  </Space>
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
                onChange={onTableSortChange<WorkspaceDocument>(setSort)}
                locale={{ emptyText: emptyList }}
              />
            </Card>
          )}
        </>
      )}

      <Modal
        open={uploadOpen}
        title={
          selectedScope
            ? `Enviar documento — ${DOCUMENT_SCOPE_LABELS[selectedScope]}`
            : 'Enviar documento'
        }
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
            <Select
              options={KIND_OPTIONS}
              showSearch
              optionFilterProp="label"
            />
          </Form.Item>
          <Form.Item name="description" label="Descrição / observação">
            <Input.TextArea
              rows={3}
              placeholder="Opcional — ex.: referência do contrato"
            />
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
            <Typography.Text
              type="secondary"
              style={{ display: 'block', marginTop: 8, fontSize: 12 }}
            >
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
          <Form.Item
            name="kind"
            label="Tipo de documento"
            rules={[{ required: true }]}
          >
            <Select
              options={KIND_OPTIONS}
              showSearch
              optionFilterProp="label"
            />
          </Form.Item>
          <Form.Item
            name="personScope"
            label="Área (PF ou PJ)"
            rules={[{ required: true }]}
          >
            <Select options={SCOPE_OPTIONS} />
          </Form.Item>
          <Form.Item name="description" label="Descrição / observação">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Para trocar o arquivo, exclua e envie novamente.
          </Typography.Text>
        </Form>
      </Modal>

      <UpgradePremiumModal
        open={upgradeOpen}
        quota={quota}
        onClose={() => setUpgradeOpen(false)}
        onUpgraded={() => detachPromise(loadQuota())}
      />
    </div>
  );
}
