import { Button, Card, Form, InputNumber, Select, Skeleton, Space, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { getControlConfigApi, updateControlConfigApi } from '../api/service';
import type { ControlConfig } from '../types';

const schema = z.object({
  mode: z.enum(['auto', 'manual']),
  strategy: z.enum(['节能模式', '高负荷模式', '稳定优先模式']),
  target_do: z.number().min(0.5).max(8),
  max_airflow: z.number().min(300).max(10000),
  manual_airflow: z.number().min(0).max(10000)
});

export function ControlPage() {
  const [form] = Form.useForm<ControlConfig>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<ControlConfig | null>(null);

  const fetchConfig = async () => {
    const data = await getControlConfigApi();
    setConfig(data);
    form.setFieldsValue(data);
  };

  useEffect(() => {
    const run = async () => {
      await fetchConfig();
      setLoading(false);
    };
    void run();
  }, []);

  const onFinish = async () => {
    const values = form.getFieldsValue();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      message.warning(parsed.error.issues[0]?.message || '参数校验失败');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateControlConfigApi(parsed.data);
      setConfig(updated);
      form.setFieldsValue(updated);
      message.success('智能曝气控制参数已更新');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card className="page-card" title="智能曝气控制参数">
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item label="控制模式" name="mode" rules={[{ required: true, message: '请选择控制模式' }]}>
            <Select
              options={[
                { label: '自动模式', value: 'auto' },
                { label: '手动模式', value: 'manual' }
              ]}
            />
          </Form.Item>

          <Form.Item label="运行策略" name="strategy" rules={[{ required: true, message: '请选择运行策略' }]}>
            <Select
              options={[
                { label: '节能模式', value: '节能模式' },
                { label: '高负荷模式', value: '高负荷模式' },
                { label: '稳定优先模式', value: '稳定优先模式' }
              ]}
            />
          </Form.Item>

          <Form.Item label="目标 DO (mg/L)" name="target_do" rules={[{ required: true, message: '请输入目标 DO' }]}>
            <InputNumber min={0.5} max={8} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="最大风量 (m³/h)" name="max_airflow" rules={[{ required: true, message: '请输入最大风量' }]}>
            <InputNumber min={300} max={10000} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="手动风量 (m³/h)" name="manual_airflow" rules={[{ required: true, message: '请输入手动风量' }]}>
            <InputNumber min={0} max={10000} style={{ width: '100%' }} />
          </Form.Item>

          <Button type="primary" htmlType="submit" loading={saving}>
            保存控制参数
          </Button>
        </Form>
      </Card>

      <Card className="page-card" title="控制说明">
        <Typography.Paragraph style={{ marginBottom: 8 }}>
          自动模式下系统会根据 DO 偏差自动调节风机风量，建议在常规工况下启用。
        </Typography.Paragraph>
        <Typography.Paragraph style={{ marginBottom: 8 }}>
          高负荷模式适用于进水冲击工况，稳定优先模式可降低波动。
        </Typography.Paragraph>
        <Typography.Paragraph style={{ marginBottom: 0 }}>
          手动模式下请配合实时监控页面观察 DO 与压力变化，避免过曝或供氧不足。
        </Typography.Paragraph>
      </Card>
    </Space>
  );
}
