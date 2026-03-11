import { Card, Col, Row, Segmented, Skeleton, Space, Statistic, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getReportOverviewApi, getReportTrendApi } from '../api/service';
import type { ReportOverview, TrendPoint } from '../types';

export function ReportPage() {
  const [days, setDays] = useState<7 | 14 | 30>(7);
  const [overview, setOverview] = useState<ReportOverview | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async (period: number) => {
    const [overviewData, trendData] = await Promise.all([getReportOverviewApi(period), getReportTrendApi(period)]);
    setOverview(overviewData);
    setTrend(trendData);
  };

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      await loadData(days);
      setLoading(false);
    };
    void run();
  }, [days]);

  const trendData = useMemo(
    () =>
      trend.map((item) => ({
        date: item.date.slice(5),
        avg_do: item.avg_do,
        avg_cod: item.avg_cod,
        energy: item.energy
      })),
    [trend]
  );

  if (loading || !overview) {
    return <Skeleton active paragraph={{ rows: 10 }} />;
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        className="page-card"
        title="报表周期"
        extra={
          <Segmented
            options={[
              { label: '近 7 天', value: 7 },
              { label: '近 14 天', value: 14 },
              { label: '近 30 天', value: 30 }
            ]}
            value={days}
            onChange={(value) => setDays(value as 7 | 14 | 30)}
          />
        }
      >
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          自动统计能耗、水质趋势与处理效率，用于运维复盘和工艺调优。
        </Typography.Paragraph>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} lg={8}>
          <Card className="page-card"><Statistic title="平均 DO (mg/L)" value={overview.avg_do} precision={2} /></Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card className="page-card"><Statistic title="平均风量 (m³/h)" value={overview.avg_airflow} precision={1} /></Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card className="page-card"><Statistic title="总能耗 (kWh)" value={overview.total_energy_kwh} precision={2} /></Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card className="page-card"><Statistic title="平均 COD (mg/L)" value={overview.avg_cod} precision={2} /></Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card className="page-card"><Statistic title="平均氨氮 (mg/L)" value={overview.avg_nh3n} precision={2} /></Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card className="page-card"><Statistic title="估算处理效率 (%)" value={overview.estimated_efficiency} precision={2} /></Card>
        </Col>
      </Row>

      <Card className="page-card" title="水质趋势（DO / COD）">
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="avg_do" stroke="#0ea5e9" strokeWidth={2} name="平均 DO" />
              <Line type="monotone" dataKey="avg_cod" stroke="#f97316" strokeWidth={2} name="平均 COD" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="page-card" title="能耗趋势">
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <BarChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="energy" fill="#14b8a6" name="能耗(kWh)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </Space>
  );
}
