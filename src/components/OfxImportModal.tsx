import {
  App,
  Button,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Steps,
  Table,
  Tag,
  Typography,
  Upload,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { UploadOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Category,
  LedgerType,
  OfxPreviewRow,
  WorkspaceAccount,
} from '../types';
import {
  confirmOfxImport,
  createCategory,
  fetchCategories,
  fetchWorkspaceAccounts,
  previewOfxImport,
} from '../services/financeApi';

type ReviewRow = OfxPreviewRow & {
  key: string;
  selected: boolean;
  categoryId: string | undefined;
  editTitle: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

function brl(amount: number) {
  return amount.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function OfxImportModal({ open, onClose, onSuccess }: Props) {
  const { message } = App.useApp();
  const [step, setStep] = useState(0);
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [accountId, setAccountId] = useState<string | undefined>();
  const [defaultIncomeCat, setDefaultIncomeCat] = useState<string | undefined>();
  const [defaultExpenseCat, setDefaultExpenseCat] = useState<
    string | undefined
  >();
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingConfirm, setLoadingConfirm] = useState(false);
  const [quickCatOpen, setQuickCatOpen] = useState(false);
  const [quickCatType, setQuickCatType] = useState<LedgerType>('EXPENSE');
  const [quickCatForm] = Form.useForm<{ name: string }>();

  const reset = useCallback(() => {
    setStep(0);
    setFile(null);
    setAccountId(undefined);
    setDefaultIncomeCat(undefined);
    setDefaultExpenseCat(undefined);
    setRows([]);
    setLoadingPreview(false);
    setLoadingConfirm(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    reset();
    void (async () => {
      try {
        const [accs, cats] = await Promise.all([
          fetchWorkspaceAccounts(),
          fetchCategories(),
        ]);
        setAccounts(accs);
        setCategories(cats);
      } catch {
        message.error('Não foi possível carregar contas/categorias');
      }
    })();
  }, [open, reset, message]);

  const incomeCats = useMemo(
    () => categories.filter((c) => c.type === 'INCOME'),
    [categories],
  );
  const expenseCats = useMemo(
    () => categories.filter((c) => c.type === 'EXPENSE'),
    [categories],
  );

  const selectedCount = useMemo(
    () => rows.filter((r) => r.selected && !r.isDuplicate).length,
    [rows],
  );

  const loadPreview = async () => {
    if (!file) {
      message.warning('Selecione um arquivo .ofx, .qfx ou .csv');
      return;
    }
    if (!accountId) {
      message.warning('Selecione a conta bancária');
      return;
    }
    if (!defaultIncomeCat || !defaultExpenseCat) {
      message.warning('Defina categorias padrão para receita e despesa');
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await previewOfxImport(file, accountId);
      setRows(
        preview.rows.map((r) => ({
          ...r,
          key: r.fitId,
          selected: !r.isDuplicate,
          categoryId:
            r.type === 'INCOME' ? defaultIncomeCat : defaultExpenseCat,
          editTitle: r.title,
        })),
      );
      setStep(1);
    } catch {
      /* interceptor */
    } finally {
      setLoadingPreview(false);
    }
  };

  const submitConfirm = async () => {
    if (!accountId) return;
    const items = rows.filter((r) => r.selected && !r.isDuplicate);
    if (items.length === 0) {
      message.warning('Nenhuma linha selecionada para importar');
      return;
    }
    const missing = items.find((r) => !r.categoryId || r.editTitle.trim().length < 2);
    if (missing) {
      message.warning('Preencha título e categoria em todas as linhas selecionadas');
      return;
    }
    setLoadingConfirm(true);
    try {
      const result = await confirmOfxImport({
        workspaceAccountId: accountId,
        items: items.map((r) => ({
          fitId: r.fitId,
          date: r.date,
          amount: r.amount,
          type: r.type,
          title: r.editTitle.trim(),
          description: r.description ?? undefined,
          categoryId: r.categoryId!,
        })),
      });
      const parts = [
        `${result.imported} importado(s)`,
        result.skippedDuplicate
          ? `${result.skippedDuplicate} duplicado(s)`
          : null,
        result.failed ? `${result.failed} falha(s)` : null,
      ].filter(Boolean);
      if (result.imported > 0) {
        message.success(parts.join(' · '));
      } else {
        message.info(parts.join(' · ') || 'Nada importado');
      }
      onSuccess();
      onClose();
    } catch {
      /* interceptor */
    } finally {
      setLoadingConfirm(false);
    }
  };

  const submitQuickCategory = async () => {
    const vals = await quickCatForm.validateFields();
    const created = await createCategory({
      name: vals.name.trim(),
      type: quickCatType,
    });
    const cats = await fetchCategories();
    setCategories(cats);
    if (quickCatType === 'INCOME') setDefaultIncomeCat(created.id);
    else setDefaultExpenseCat(created.id);
    setRows((prev) =>
      prev.map((r) =>
        r.type === quickCatType && !r.categoryId
          ? { ...r, categoryId: created.id }
          : r,
      ),
    );
    message.success('Categoria criada');
    setQuickCatOpen(false);
  };

  const columns: ColumnsType<ReviewRow> = [
    {
      title: 'Data',
      dataIndex: 'date',
      width: 110,
      render: (d: string) =>
        d.slice(0, 10).split('-').reverse().join('/'),
    },
    {
      title: 'Tipo',
      dataIndex: 'type',
      width: 100,
      render: (t: LedgerType, row) => (
        <Space size={4} wrap>
          <Tag color={t === 'INCOME' ? 'green' : 'red'}>
            {t === 'INCOME' ? 'Receita' : 'Despesa'}
          </Tag>
          {row.isDuplicate && <Tag>Já importado</Tag>}
        </Space>
      ),
    },
    {
      title: 'Valor',
      dataIndex: 'amount',
      width: 120,
      align: 'right',
      render: (a: number) => brl(a),
    },
    {
      title: 'Título',
      dataIndex: 'editTitle',
      render: (_: string, row) => (
        <Input
          value={row.editTitle}
          disabled={row.isDuplicate}
          onChange={(e) => {
            const v = e.target.value;
            setRows((prev) =>
              prev.map((r) =>
                r.key === row.key ? { ...r, editTitle: v } : r,
              ),
            );
          }}
        />
      ),
    },
    {
      title: 'Categoria',
      dataIndex: 'categoryId',
      width: 200,
      render: (_: string | undefined, row) => {
        const opts = (row.type === 'INCOME' ? incomeCats : expenseCats).map(
          (c) => ({ value: c.id, label: c.name }),
        );
        return (
          <Select
            style={{ width: '100%' }}
            disabled={row.isDuplicate}
            value={row.categoryId}
            options={opts}
            placeholder="Categoria"
            onChange={(v) =>
              setRows((prev) =>
                prev.map((r) =>
                  r.key === row.key ? { ...r, categoryId: v } : r,
                ),
              )
            }
          />
        );
      },
    },
  ];

  return (
    <>
      <Modal
        open={open}
        title="Importar extrato (OFX / CSV)"
        width={960}
        destroyOnClose
        onCancel={onClose}
        footer={
          step === 0 ? (
            <Space>
              <Button onClick={onClose}>Cancelar</Button>
              <Button
                type="primary"
                loading={loadingPreview}
                onClick={() => void loadPreview()}
              >
                Analisar arquivo
              </Button>
            </Space>
          ) : (
            <Space>
              <Button
                onClick={() => setStep(0)}
                disabled={loadingConfirm}
              >
                Voltar
              </Button>
              <Button onClick={onClose} disabled={loadingConfirm}>
                Cancelar
              </Button>
              <Button
                type="primary"
                loading={loadingConfirm}
                onClick={() => void submitConfirm()}
              >
                Importar {selectedCount > 0 ? `(${selectedCount})` : ''}
              </Button>
            </Space>
          )
        }
      >
        <Steps
          size="small"
          current={step}
          style={{ marginBottom: 20 }}
          items={[
            { title: 'Arquivo e padrões' },
            { title: 'Revisar lançamentos' },
          ]}
        />

        {step === 0 && (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <Typography.Text strong>Arquivo OFX ou CSV</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <Upload
                  accept=".ofx,.qfx,.csv"
                  maxCount={1}
                  beforeUpload={(f) => {
                    setFile(f);
                    return false;
                  }}
                  onRemove={() => setFile(null)}
                  fileList={
                    file
                      ? [
                          {
                            uid: '-1',
                            name: file.name,
                            status: 'done',
                          },
                        ]
                      : []
                  }
                >
                  <Button icon={<UploadOutlined />}>
                    Selecionar .ofx / .qfx / .csv
                  </Button>
                </Upload>
              </div>
            </div>

            <div>
              <Typography.Text strong>Conta bancária</Typography.Text>
              <Select
                style={{ width: '100%', marginTop: 8 }}
                placeholder="Conta do espaço"
                value={accountId}
                options={accounts.map((a) => ({
                  value: a.id,
                  label: a.bankName ? `${a.name} · ${a.bankName}` : a.name,
                }))}
                onChange={setAccountId}
                notFoundContent="Cadastre uma conta em Espaços → detalhe do espaço"
              />
            </div>

            <Space wrap style={{ width: '100%' }} size="middle">
              <div style={{ minWidth: 240, flex: 1 }}>
                <Typography.Text strong>Categoria padrão · Receitas</Typography.Text>
                <Space.Compact style={{ width: '100%', marginTop: 8 }}>
                  <Select
                    style={{ width: '100%' }}
                    placeholder="Receitas"
                    value={defaultIncomeCat}
                    options={incomeCats.map((c) => ({
                      value: c.id,
                      label: c.name,
                    }))}
                    onChange={setDefaultIncomeCat}
                  />
                  <Button
                    onClick={() => {
                      setQuickCatType('INCOME');
                      quickCatForm.resetFields();
                      setQuickCatOpen(true);
                    }}
                  >
                    Nova
                  </Button>
                </Space.Compact>
              </div>
              <div style={{ minWidth: 240, flex: 1 }}>
                <Typography.Text strong>Categoria padrão · Despesas</Typography.Text>
                <Space.Compact style={{ width: '100%', marginTop: 8 }}>
                  <Select
                    style={{ width: '100%' }}
                    placeholder="Despesas"
                    value={defaultExpenseCat}
                    options={expenseCats.map((c) => ({
                      value: c.id,
                      label: c.name,
                    }))}
                    onChange={setDefaultExpenseCat}
                  />
                  <Button
                    onClick={() => {
                      setQuickCatType('EXPENSE');
                      quickCatForm.resetFields();
                      setQuickCatOpen(true);
                    }}
                  >
                    Nova
                  </Button>
                </Space.Compact>
              </div>
            </Space>

            <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
              CSV: use cabeçalhos como Data, Título/Histórico e Valor (sinal
              negativo = despesa), ou Débito/Crédito. Delimitador «;» ou «,».
              No próximo passo você pode desmarcar linhas e ajustar categoria
              ou título. Já importados (mesmo ID) ficam bloqueados.
            </Typography.Paragraph>
          </Space>
        )}

        {step === 1 && (
          <Table<ReviewRow>
            size="small"
            rowKey="key"
            columns={columns}
            dataSource={rows}
            pagination={{ pageSize: 20, showSizeChanger: true }}
            scroll={{ x: 800, y: 420 }}
            rowSelection={{
              selectedRowKeys: rows
                .filter((r) => r.selected)
                .map((r) => r.key),
              getCheckboxProps: (r) => ({ disabled: r.isDuplicate }),
              onChange: (keys) => {
                const set = new Set(keys);
                setRows((prev) =>
                  prev.map((r) => ({
                    ...r,
                    selected: r.isDuplicate ? false : set.has(r.key),
                  })),
                );
              },
            }}
          />
        )}
      </Modal>

      <Modal
        open={quickCatOpen}
        title={
          quickCatType === 'INCOME'
            ? 'Nova categoria de receita'
            : 'Nova categoria de despesa'
        }
        okText="Criar"
        cancelText="Voltar"
        onCancel={() => setQuickCatOpen(false)}
        onOk={() => void submitQuickCategory()}
        destroyOnClose
      >
        <Form form={quickCatForm} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item
            name="name"
            label="Nome"
            rules={[
              { required: true, message: 'Informe o nome' },
              { min: 2, message: 'Mínimo 2 caracteres' },
            ]}
          >
            <Input placeholder="Ex.: Importação bancária" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
