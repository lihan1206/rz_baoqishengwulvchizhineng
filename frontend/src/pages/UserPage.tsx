import { DeleteOutlined, EditOutlined, ExclamationCircleFilled, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Skeleton,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import {
  createUserApi,
  deleteUserApi,
  getOperationLogsApi,
  getUsersApi,
  updateUserApi
} from '../api/service';
import type { ManagedUser, OperationLog } from '../types';

const { confirm } = Modal;

const createSchema = z.object({
  username: z.string().min(3, '用户名至少 3 位'),
  full_name: z.string().min(2, '姓名至少 2 位'),
  role: z.enum(['管理员', '操作员', '运维员']),
  password: z.string().min(6, '密码至少 6 位'),
  is_active: z.boolean()
});

const updateSchema = z.object({
  full_name: z.string().min(2, '姓名至少 2 位'),
  role: z.enum(['管理员', '操作员', '运维员']),
  password: z.string().optional(),
  is_active: z.boolean()
});

type UserForm = {
  username?: string;
  full_name: string;
  role: '管理员' | '操作员' | '运维员';
  password?: string;
  is_active: boolean;
};

export function UserPage() {
  const [form] = Form.useForm<UserForm>();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [logs, setLogs] = useState<OperationLog[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    const [userList, logList] = await Promise.all([getUsersApi(), getOperationLogsApi()]);
    setUsers(userList);
    setLogs(logList);
  };

  useEffect(() => {
    const run = async () => {
      await fetchData();
      setLoading(false);
    };
    void run();
  }, []);

  const openCreate = () => {
    setEditingUser(null);
    form.setFieldsValue({
      username: '',
      full_name: '',
      role: '操作员',
      password: '',
      is_active: true
    });
    setModalOpen(true);
  };

  const openEdit = (user: ManagedUser) => {
    setEditingUser(user);
    form.setFieldsValue({
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      password: '',
      is_active: user.is_active
    });
    setModalOpen(true);
  };

  const saveUser = async () => {
    const values = form.getFieldsValue();
    setSaving(true);
    try {
      if (editingUser) {
        const parsed = updateSchema.safeParse(values);
        if (!parsed.success) {
          message.warning(parsed.error.issues[0]?.message || '参数校验失败');
          return;
        }
        const payload = {
          full_name: parsed.data.full_name,
          role: parsed.data.role,
          is_active: parsed.data.is_active,
          ...(parsed.data.password ? { password: parsed.data.password } : {})
        };
        await updateUserApi(editingUser.id, payload);
        message.success('用户信息已更新');
      } else {
        const parsed = createSchema.safeParse(values);
        if (!parsed.success) {
          message.warning(parsed.error.issues[0]?.message || '参数校验失败');
          return;
        }
        await createUserApi({
          username: parsed.data.username,
          full_name: parsed.data.full_name,
          role: parsed.data.role,
          password: parsed.data.password
        });
        message.success('用户已创建');
      }
      setModalOpen(false);
      await fetchData();
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = (user: ManagedUser) => {
    confirm({
      title: '确认删除该用户？',
      icon: <ExclamationCircleFilled style={{ color: '#f59e0b' }} />,
      content: `用户“${user.full_name}（${user.username}）”删除后不可恢复，相关权限将立即失效。`,
      okText: '确认删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteUserApi(user.id);
        message.success('用户已删除');
        await fetchData();
      }
    });
  };

  const userColumns: ColumnsType<ManagedUser> = useMemo(
    () => [
      { title: '用户名', dataIndex: 'username' },
      { title: '姓名', dataIndex: 'full_name' },
      { title: '角色', dataIndex: 'role', render: (value: string) => <Tag color="blue">{value}</Tag> },
      {
        title: '状态',
        dataIndex: 'is_active',
        render: (value: boolean) => <Tag color={value ? 'green' : 'default'}>{value ? '启用' : '停用'}</Tag>
      },
      {
        title: '创建时间',
        dataIndex: 'created_at',
        render: (value: string) => new Date(value).toLocaleString('zh-CN', { hour12: false })
      },
      {
        title: '操作',
        key: 'action',
        render: (_, record) => (
          <Space>
            <Button icon={<EditOutlined />} onClick={() => openEdit(record)}>
              编辑
            </Button>
            <Button danger icon={<DeleteOutlined />} onClick={() => deleteUser(record)}>
              删除
            </Button>
          </Space>
        )
      }
    ],
    []
  );

  const logColumns: ColumnsType<OperationLog> = useMemo(
    () => [
      {
        title: '时间',
        dataIndex: 'created_at',
        render: (value: string) => new Date(value).toLocaleString('zh-CN', { hour12: false })
      },
      { title: '操作人', dataIndex: 'operator' },
      { title: '动作', dataIndex: 'action' },
      { title: '模块', dataIndex: 'target' },
      { title: '详情', dataIndex: 'detail' }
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
        title="用户权限管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新建用户
          </Button>
        }
      >
        <Typography.Paragraph type="secondary">
          支持管理员、操作员、运维员分级授权，删除与修改操作均会写入操作日志。
        </Typography.Paragraph>
        <Table rowKey="id" dataSource={users} columns={userColumns} pagination={{ pageSize: 6 }} scroll={{ x: 980 }} />
      </Card>

      <Card className="page-card" title="操作日志">
        <Table rowKey="id" dataSource={logs} columns={logColumns} pagination={{ pageSize: 8 }} scroll={{ x: 980 }} />
      </Card>

      <Modal
        title={editingUser ? '编辑用户' : '新建用户'}
        open={modalOpen}
        onOk={() => void saveUser()}
        onCancel={() => setModalOpen(false)}
        okText="保存"
        cancelText="取消"
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical">
          <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input disabled={Boolean(editingUser)} placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item label="姓名" name="full_name" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="请输入姓名" />
          </Form.Item>
          <Form.Item label="角色" name="role" rules={[{ required: true, message: '请选择角色' }]}>
            <Select
              options={[
                { label: '管理员', value: '管理员' },
                { label: '操作员', value: '操作员' },
                { label: '运维员', value: '运维员' }
              ]}
            />
          </Form.Item>
          <Form.Item
            label={editingUser ? '重置密码（可选）' : '登录密码'}
            name="password"
            rules={editingUser ? [] : [{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder={editingUser ? '不填则保持原密码' : '请输入密码'} />
          </Form.Item>
          <Form.Item label="账号状态" name="is_active" valuePropName="checked">
            <Switch checkedChildren="启用" unCheckedChildren="停用" />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}
