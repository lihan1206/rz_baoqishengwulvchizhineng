import { Result, Spin, message } from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getMeApi } from './api/service';
import { AppLayout, type PageKey } from './layouts/AppLayout';
import { AlarmPage } from './pages/AlarmPage';
import { ControlPage } from './pages/ControlPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ProcessPage } from './pages/ProcessPage';
import { ReportPage } from './pages/ReportPage';
import { UserPage } from './pages/UserPage';
import type { CurrentUser } from './types';

function App() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState<PageKey>('dashboard');

  const bootstrap = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setUser(null);
      setChecking(false);
      return;
    }

    try {
      const me = await getMeApi();
      setUser(me);
    } catch {
      localStorage.removeItem('access_token');
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const pageNode = useMemo(() => {
    if (!user) {
      return <Result status="403" title="未授权" subTitle="请先登录后访问系统" />;
    }

    switch (page) {
      case 'dashboard':
        return <DashboardPage />;
      case 'control':
        return <ControlPage />;
      case 'process':
        return <ProcessPage />;
      case 'alarms':
        return <AlarmPage />;
      case 'reports':
        return <ReportPage />;
      case 'users':
        return <UserPage />;
      default:
        return <DashboardPage />;
    }
  }, [page, user]);

  const logout = () => {
    localStorage.removeItem('access_token');
    setUser(null);
    setPage('dashboard');
    message.success('已退出登录');
  };

  if (checking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" tip="系统初始化中..." />
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLoginSuccess={bootstrap} />;
  }

  return (
    <AppLayout current={page} onChange={setPage} user={user} onLogout={logout}>
      {pageNode}
    </AppLayout>
  );
}

export default App;
