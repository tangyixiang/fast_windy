import { Button, Card, Form, Input, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';

const { Title } = Typography;

interface Props {
  onLogin: (payload: { username: string; password: string }) => Promise<void>;
}

export default function LoginPage({ onLogin }: Props) {
  const [form] = Form.useForm();

  return (
    <div className="login-wrap">
      <Card className="login-card" bordered={false}>
        <Title level={2}>Fast Windy 管理平台</Title>
        <Form layout="vertical" form={form} initialValues={{ username: 'admin', password: 'admin123' }}>
          <Form.Item name="username" rules={[{ required: true, message: '请输入账号' }]}>
            <Input size="large" prefix={<UserOutlined />} placeholder="请输入账号" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password size="large" prefix={<LockOutlined />} placeholder="请输入密码" />
          </Form.Item>
          <Button
            type="primary"
            block
            size="large"
            onClick={async () => {
              const values = await form.validateFields();
              await onLogin(values);
            }}
          >
            登录
          </Button>
        </Form>
      </Card>
    </div>
  );
}
