import { Button, Card, Col, Form, InputNumber, Row, Select, Skeleton, Space, Statistic, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { getProcessConfigApi, triggerBackwashApi, updateProcessConfigApi } from '../api/service';
import type { ProcessConfig } from '../types';

const schema = z.object({
  backwash_mode: z.enum(['定时触发', '压差触发']),
  backwash_interval_minutes: z.number().int().min(30).max(1440),
  pressure_diff_threshold: z.number().min(1).max(100)
});

export function ProcessPage() {
  const [form] = Form.useForm<ProcessConfig>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [config, setConfig] = useState<ProcessConfig | null>(null);

  const fetchConfig = async () => {
    const data = await getProcessConfigApi();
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

  const saveConfig = async () => {
    const values = form.getFieldsValue();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      message.warning(parsed.error.issues[0]?.message || '参数校验失败');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProcessConfigApi(parsed.data);
      setConfig(updated);
      form.setFieldsValue(updated);
      message.success('工艺参数已更新');
    } finally {
      setSaving(false);
    }
  };

  const triggerBackwash = async () => {
    setTriggering(true);
    try {
      const result = await triggerBackwashApi();
      message.success(result.message);
      await fetchConfig();
    } finally {
      setTriggering(false);
    }
  };

  if (loading || !config) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card className="page-card">
            <Statistic title="滤料堵塞估算 (%)" value={config.clogging_level} precision={1} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="page-card">
            <Statistic title="污泥浓度估算 (mg/L)" value={config.sludge_concentration} precision={0} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="page-card">
            <Statistic
              title="最近反冲洗时间"
              value={config.last_backwash_at ? new Date(config.last_backwash_at).toLocaleString('zh-CN', { hour12: false }) : '暂无'}
            />
          </Card>
        </Col>
      </Row>

      <Card className="page-card" title="工艺优化参数">
        <Form form={form} layout="vertical" onFinish={saveConfig}>
          <Form.Item label="反冲洗触发方式" name="backwash_mode" rules={[{ required: true, message: '请选择触发方式' }]}>
            <Select options={[{ label: '定时触发', value: '定时触发' }, { label: '压差触发', value: '压差触发' }]} />
          </Form.Item>

          <Form.Item label="反冲洗周期（分钟）" name="backwash_interval_minutes" rules={[{ required: true, message: '请输入周期' }]}>
            <InputNumber min={30} max={1440} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="压差阈值（kPa）" name="pressure_diff_threshold" rules={[{ required: true, message: '请输入压差阈值' }]}>
            <InputNumber min={1} max={100} style={{ width: '100%' }} />
          </Form.Item>

          <Space>
            <Button type="primary" htmlType="submit" loading={saving}>
              保存工艺参数
            </Button>
            <Button onClick={triggerBackwash} loading={triggering}>
              手动触发反冲洗
            </Button>
          </Space>
        </Form>
      </Card>

      <Card className="page-card" title="工艺说明">
        <Typography.Paragraph style={{ marginBottom: 8 }}>
          压差触发模式可在滤料堵塞趋势上升时自动执行反冲洗，建议在高负荷时段启用。
        </Typography.Paragraph>
        <Typography.Paragraph style={{ marginBottom: 0 }}>
          手动触发会立即更新反冲洗时间并刷新堵塞估算值，请确认现场设备允许操作。
        </Typography.Paragraph>
      </Card>
    </Space>
  );
}
