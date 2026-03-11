import {
  AlertOutlined,
  BarChartOutlined,
  ControlOutlined,
  DashboardOutlined,
  PoweroffOutlined,
  TeamOutlined,
  ToolOutlined
} from '@ant-design/icons';
import { Avatar, Button, Layout, Menu, Space, Tag, Typography } from 'antd';
import type { ReactNode } from 'react';
import type { CurrentUser } from '../types';

const { Header, Sider, Content } = Layout;

export type PageKey = 'dashboard' | 'control' | 'process' | 'alarms' | 'reports' | 'users';

type Props = {
  current: PageKey;
  onChange: (key: PageKey) => void;
  user: CurrentUser;
  onLogout: () => void;
  children: ReactNode;
};

const menuItems = [
  { key: 'dashboard', icon: <DashboardOutlined />, label: '实时监控' },
  { key: 'control', icon: <ControlOutlined />, label: '智能曝气控制' },
  { key: 'process', icon: <ToolOutlined />, label: '工艺优化' },
  { key: 'alarms', icon: <AlertOutlined />, label: '报警中心' },
  { key: 'reports', icon: <BarChartOutlined />, label: '数据报表' },
  { key: 'users', icon: <TeamOutlined />, label: '用户管理' }
];

export function AppLayout({ current, onChange, user, onLogout, children }: Props) {
  return (
    <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        style={{ background: '#0f172a' }}
      >
        <div style={{ color: '#f8fafc', padding: '20px 16px', fontWeight: 700, lineHeight: 1.5 }}>
          曝气生物滤池
          <br />
          智能控制平台
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[current]}
          items={menuItems}
          onClick={(event) => onChange(event.key as PageKey)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: 'rgba(248, 250, 252, 0.85)',
            backdropFilter: 'blur(12px)',
            padding: '0 20px',
            borderBottom: '1px solid #e2e8f0'
          }}
        >
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Typography.Title level={4} style={{ margin: 0 }}>
              智能曝气与工艺控制系统
            </Typography.Title>
            <Space>
              <Avatar style={{ backgroundColor: '#0ea5e9' }}>{user.full_name.slice(0, 1)}</Avatar>
              <div>
                <Typography.Text strong>{user.full_name}</Typography.Text>
                <br />
                <Tag color="cyan" style={{ marginTop: 2 }}>
                  {user.role}
                </Tag>
              </div>
              <Button danger icon={<PoweroffOutlined />} onClick={onLogout}>
                退出登录
              </Button>
            </Space>
          </Space>
        </Header>
        <Content style={{ padding: 20 }}>
          <main>{children}</main>
        </Content>
      </Layout>
    </Layout>
  );
}
