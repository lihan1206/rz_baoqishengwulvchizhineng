import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Card, Form, Input, Typography, message } from 'antd';
import { useState } from 'react';
import { z } from 'zod';
import { loginApi } from '../api/service';

type Props = {
  onLoginSuccess: () => Promise<void>;
};

const loginSchema = z.object({
  username: z.string().min(3, '用户名至少 3 位'),
  password: z.string().min(6, '密码至少 6 位')
});

export function LoginPage({ onLoginSuccess }: Props) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: { username: string; password: string }) => {
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      message.warning(parsed.error.issues[0]?.message || '输入不合法');
      return;
    }

    setLoading(true);
    try {
      const data = await loginApi(values.username, values.password);
      localStorage.setItem('access_token', data.access_token);
      await onLoginSuccess();
      message.success('登录成功');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'linear-gradient(140deg, rgba(14,165,233,0.18) 0%, rgba(148,163,184,0.14) 55%, rgba(2,132,199,0.16) 100%)'
      }}
    >
      <Card className="page-card" style={{ width: 420 }}>
        <Typography.Title level={3} style={{ marginBottom: 6 }}>
          曝气生物滤池智能控制系统
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          支持实时监控、智能曝气调节、报警诊断与工艺优化
        </Typography.Paragraph>

        <Form layout="vertical" onFinish={handleSubmit} autoComplete="off">
          <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined />} placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item label="密码" name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            登录系统
          </Button>
        </Form>

        <Typography.Paragraph style={{ marginTop: 16, marginBottom: 0 }} type="secondary">
          测试账号：管理员 `admin / 123456`
        </Typography.Paragraph>
      </Card>
    </section>
  );
}
