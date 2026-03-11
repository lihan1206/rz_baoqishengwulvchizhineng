import { DeleteOutlined, EditOutlined, ExclamationCircleFilled, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Segmented,
  Skeleton,
  Space,
  Table,
  Tag,
  Typography,
  message
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import {
  ackAlarmApi,
  createAlarmRuleApi,
  deleteAlarmRuleApi,
  getAlarmRecordsApi,
  getAlarmRulesApi,
  updateAlarmRuleApi
} from '../api/service';
import type { AlarmRecord, AlarmRule } from '../types';

const { confirm } = Modal;

const metricOptions = [
  { label: '溶解氧 DO', value: 'do_value' },
  { label: '水温', value: 'temperature' },
  { label: '液位', value: 'water_level' },
  { label: '压力', value: 'pressure' },
  { label: '空气流量', value: 'airflow' },
  { label: 'pH', value: 'ph' },
  { label: '氨氮', value: 'nh3n' },
  { label: 'COD', value: 'cod' }
];

const metricLabelMap: Record<string, string> = Object.fromEntries(metricOptions.map((item) => [item.value, item.label]));

const ruleSchema = z
  .object({
    name: z.string().min(2, '规则名称至少 2 个字符').max(60, '规则名称不能超过 60 个字符'),
    metric: z.string().min(1, '请选择监测指标'),
    min_value: z.number().nullable().optional(),
    max_value: z.number().nullable().optional(),
    level: z.enum(['警告', '严重']),
    enabled: z.enum(['是', '否'])
  })
  .transform((value) => ({
    ...value,
    min_value: value.min_value ?? null,
    max_value: value.max_value ?? null
  }))
  .refine((value) => value.min_value !== null || value.max_value !== null, {
    message: '最小值和最大值不能同时为空'
  });

type RuleForm = Omit<AlarmRule, 'id' | 'created_at'>;

export function AlarmPage() {
  const [form] = Form.useForm<RuleForm>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rules, setRules] = useState<AlarmRule[]>([]);
  const [records, setRecords] = useState<AlarmRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'未处理' | '已确认'>('未处理');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlarmRule | null>(null);

  const fetchAll = async () => {
    const [ruleList, recordList] = await Promise.all([getAlarmRulesApi(), getAlarmRecordsApi(statusFilter)]);
    setRules(ruleList);
    setRecords(recordList);
  };

  useEffect(() => {
    const run = async () => {
      await fetchAll();
      setLoading(false);
    };
    void run();
  }, [statusFilter]);

  const openCreate = () => {
    setEditingRule(null);
    form.setFieldsValue({
      name: '',
      metric: 'do_value',
      min_value: 2,
      max_value: null,
      level: '警告',
      enabled: '是'
    });
    setModalOpen(true);
  };

  const openEdit = (rule: AlarmRule) => {
    setEditingRule(rule);
    form.setFieldsValue({
      name: rule.name,
      metric: rule.metric,
      min_value: rule.min_value,
      max_value: rule.max_value,
      level: rule.level,
      enabled: rule.enabled
    });
    setModalOpen(true);
  };

  const saveRule = async () => {
    const values = form.getFieldsValue();
    const parsed = ruleSchema.safeParse(values);
    if (!parsed.success) {
      message.warning(parsed.error.issues[0]?.message || '报警规则参数不合法');
      return;
    }

    setSaving(true);
    try {
      if (editingRule) {
        await updateAlarmRuleApi(editingRule.id, parsed.data);
        message.success('报警规则已更新');
      } else {
        await createAlarmRuleApi(parsed.data);
        message.success('报警规则已创建');
      }
      setModalOpen(false);
      await fetchAll();
    } finally {
      setSaving(false);
    }
  };

  const deleteRule = (rule: AlarmRule) => {
    confirm({
      title: '确认删除报警规则？',
      icon: <ExclamationCircleFilled style={{ color: '#f59e0b' }} />,
      content: `规则“${rule.name}”删除后不可恢复，相关阈值监测将立即停止。`,
      okText: '确认删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteAlarmRuleApi(rule.id);
        message.success('报警规则已删除');
        await fetchAll();
      }
    });
  };

  const ackAlarm = async (record: AlarmRecord) => {
    await ackAlarmApi(record.id);
    message.success('报警已确认');
    await fetchAll();
  };

  const ruleColumns: ColumnsType<AlarmRule> = useMemo(
    () => [
      {
        title: '规则名称',
        dataIndex: 'name'
      },
      {
        title: '监测指标',
        dataIndex: 'metric',
        render: (value: string) => metricLabelMap[value] || value
      },
      {
        title: '最小阈值',
        dataIndex: 'min_value',
        render: (value: number | null) => (value === null ? '-' : value)
      },
      {
        title: '最大阈值',
        dataIndex: 'max_value',
        render: (value: number | null) => (value === null ? '-' : value)
      },
      {
        title: '级别',
        dataIndex: 'level',
        render: (value: string) => <Tag color={value === '严重' ? 'red' : 'gold'}>{value}</Tag>
      },
      {
        title: '启用',
        dataIndex: 'enabled',
        render: (value: string) => <Tag color={value === '是' ? 'green' : 'default'}>{value}</Tag>
      },
      {
        title: '操作',
        key: 'action',
        render: (_, record) => (
          <Space>
            <Button icon={<EditOutlined />} onClick={() => openEdit(record)}>
              编辑
            </Button>
            <Button danger icon={<DeleteOutlined />} onClick={() => deleteRule(record)}>
              删除
            </Button>
          </Space>
        )
      }
    ],
    []
  );

  const recordColumns: ColumnsType<AlarmRecord> = useMemo(
    () => [
      {
        title: '报警时间',
        dataIndex: 'created_at',
        render: (value: string) => new Date(value).toLocaleString('zh-CN', { hour12: false })
      },
      {
        title: '报警内容',
        dataIndex: 'message'
      },
      {
        title: '指标',
        dataIndex: 'metric',
        render: (value: string) => metricLabelMap[value] || value
      },
      {
        title: '数值',
        dataIndex: 'value',
        render: (value: number) => value.toFixed(2)
      },
      {
        title: '等级',
        dataIndex: 'level',
        render: (value: string) => <Tag color={value === '严重' ? 'red' : 'orange'}>{value}</Tag>
      },
      {
        title: '状态',
        dataIndex: 'status',
        render: (value: string) => <Tag color={value === '未处理' ? 'volcano' : 'green'}>{value}</Tag>
      },
      {
        title: '操作',
        key: 'ack',
        render: (_, record) => (
          <Button type="link" disabled={record.status === '已确认'} onClick={() => void ackAlarm(record)}>
            确认报警
          </Button>
        )
      }
    ],
    []
  );

  if (loading) {
    return <Skeleton active paragraph={{ rows: 12 }} />;
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        className="page-card"
        title="报警规则管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新建报警规则
          </Button>
        }
      >
        <Table rowKey="id" dataSource={rules} columns={ruleColumns} pagination={{ pageSize: 6 }} scroll={{ x: 900 }} />
      </Card>

      <Card
        className="page-card"
        title="报警记录"
        extra={
          <Segmented
            options={[
              { label: '未处理', value: '未处理' },
              { label: '已确认', value: '已确认' }
            ]}
            value={statusFilter}
            onChange={(value) => setStatusFilter(value as '未处理' | '已确认')}
          />
        }
      >
        <Typography.Paragraph type="secondary">
          系统会根据阈值自动生成报警记录，支持人工确认并留痕。
        </Typography.Paragraph>
        <Table rowKey="id" dataSource={records} columns={recordColumns} pagination={{ pageSize: 8 }} scroll={{ x: 960 }} />
      </Card>

      <Modal
        title={editingRule ? '编辑报警规则' : '新建报警规则'}
        open={modalOpen}
        onOk={() => void saveRule()}
        onCancel={() => setModalOpen(false)}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item label="规则名称" name="name" rules={[{ required: true, message: '请输入规则名称' }]}>
            <Input placeholder="例如：DO 过低报警" />
          </Form.Item>
          <Form.Item label="监测指标" name="metric" rules={[{ required: true, message: '请选择监测指标' }]}>
            <Select options={metricOptions} />
          </Form.Item>
          <Form.Item label="最小阈值" name="min_value">
            <InputNumber style={{ width: '100%' }} placeholder="可选" />
          </Form.Item>
          <Form.Item label="最大阈值" name="max_value">
            <InputNumber style={{ width: '100%' }} placeholder="可选" />
          </Form.Item>
          <Form.Item label="报警级别" name="level" rules={[{ required: true, message: '请选择报警级别' }]}>
            <Select options={[{ label: '警告', value: '警告' }, { label: '严重', value: '严重' }]} />
          </Form.Item>
          <Form.Item label="是否启用" name="enabled" rules={[{ required: true, message: '请选择是否启用' }]}>
            <Select options={[{ label: '是', value: '是' }, { label: '否', value: '否' }]} />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}
