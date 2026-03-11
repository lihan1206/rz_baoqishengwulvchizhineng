import { Card, Col, InputNumber, Row, Skeleton, Space, Statistic, Typography, Button, message } from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { z } from 'zod';
import { getHistoryApi, getRealtimeApi, getSamplingConfigApi, updateSamplingConfigApi } from '../api/service';
import type { DashboardRealtime, SensorReading, SystemConfig } from '../types';

const samplingSchema = z.number().int().min(10, '采样间隔不能小于 10 秒').max(300, '采样间隔不能大于 300 秒');

function formatDateTime(input: string): string {
  return new Date(input).toLocaleString('zh-CN', { hour12: false });
}

export function DashboardPage() {
  const [realtime, setRealtime] = useState<DashboardRealtime | null>(null);
  const [history, setHistory] = useState<SensorReading[]>([]);
  const [sampling, setSampling] = useState<SystemConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingSampling, setUpdatingSampling] = useState(false);

  const fetchData = useCallback(async () => {
    const [realtimeRes, historyRes, samplingRes] = await Promise.all([
      getRealtimeApi(),
      getHistoryApi(24),
      getSamplingConfigApi()
    ]);
    setRealtime(realtimeRes);
    setHistory(historyRes.items);
    setSampling(samplingRes);
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    const run = async () => {
      await fetchData();
      setLoading(false);
      timer = window.setTimeout(run, 10000);
    };
    void run();

    return () => {
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, [fetchData]);

  const chartData = useMemo(
    () =>
      history.slice(-120).map((item) => ({
        time: new Date(item.created_at).toLocaleTimeString('zh-CN', { hour12: false }),
        do_value: item.do_value,
        airflow: item.airflow,
        pressure: item.pressure,
        cod: item.cod
      })),
    [history]
  );

  const handleSamplingSave = async () => {
    if (!sampling) {
      return;
    }
    const parsed = samplingSchema.safeParse(sampling.sampling_seconds);
    if (!parsed.success) {
      message.warning(parsed.error.issues[0]?.message || '采样间隔不合法');
      return;
    }
    setUpdatingSampling(true);
    try {
      const updated = await updateSamplingConfigApi(parsed.data);
      setSampling(updated);
      message.success('采样频率已更新');
    } finally {
      setUpdatingSampling(false);
    }
  };

  if (loading || !realtime || !sampling) {
    return <Skeleton active paragraph={{ rows: 12 }} />;
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} lg={6}>
          <Card className="page-card">
            <Statistic title="溶解氧 (mg/L)" value={realtime.reading.do_value} precision={2} />
          </Card>
        </Col>
        <Col xs={24} md={12} lg={6}>
          <Card className="page-card">
            <Statistic title="空气流量 (m³/h)" value={realtime.reading.airflow} precision={0} />
          </Card>
        </Col>
        <Col xs={24} md={12} lg={6}>
          <Card className="page-card">
            <Statistic title="压力 (kPa)" value={realtime.reading.pressure} precision={2} />
          </Card>
        </Col>
        <Col xs={24} md={12} lg={6}>
          <Card className="page-card">
            <Statistic title="未处理报警" value={realtime.pending_alarm_count} valueStyle={{ color: '#dc2626' }} />
          </Card>
        </Col>
      </Row>

      <Card className="page-card" title="运行状态总览">
        <Row gutter={[16, 12]}>
          <Col xs={24} md={8}>
            <Typography.Text type="secondary">当前控制模式</Typography.Text>
            <Typography.Title level={4} style={{ marginTop: 6 }}>
              {realtime.control_mode === 'auto' ? '自动模式' : '手动模式'}
            </Typography.Title>
          </Col>
          <Col xs={24} md={8}>
            <Typography.Text type="secondary">控制策略</Typography.Text>
            <Typography.Title level={4} style={{ marginTop: 6 }}>
              {realtime.strategy}
            </Typography.Title>
          </Col>
          <Col xs={24} md={8}>
            <Typography.Text type="secondary">最近采样时间</Typography.Text>
            <Typography.Title level={4} style={{ marginTop: 6 }}>
              {formatDateTime(realtime.reading.created_at)}
            </Typography.Title>
          </Col>
        </Row>
      </Card>

      <Card className="page-card" title="采集频率设置">
        <Space wrap>
          <Typography.Text>数据采样间隔（秒）</Typography.Text>
          <InputNumber
            min={10}
            max={300}
            value={sampling.sampling_seconds}
            onChange={(value) =>
              setSampling((prev) =>
                prev
                  ? {
                      ...prev,
                      sampling_seconds: Number(value || prev.sampling_seconds)
                    }
                  : prev
              )
            }
          />
          <Button type="primary" onClick={handleSamplingSave} loading={updatingSampling}>
            保存设置
          </Button>
        </Space>
      </Card>

      <Card className="page-card" title="24 小时趋势曲线">
        <div style={{ width: '100%', height: 360 }}>
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <XAxis dataKey="time" minTickGap={24} />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Line type="monotone" dataKey="do_value" stroke="#0284c7" strokeWidth={2} dot={false} yAxisId="left" name="DO" />
              <Line type="monotone" dataKey="pressure" stroke="#0f766e" strokeWidth={2} dot={false} yAxisId="left" name="压力" />
              <Line type="monotone" dataKey="airflow" stroke="#ea580c" strokeWidth={2} dot={false} yAxisId="right" name="空气流量" />
              <Line type="monotone" dataKey="cod" stroke="#8b5cf6" strokeWidth={2} dot={false} yAxisId="right" name="COD" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </Space>
  );
}
