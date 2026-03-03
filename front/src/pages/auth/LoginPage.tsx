import { Button, Card, Form, Input, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

interface Props {
  onLogin: (payload: { username: string; password: string }) => Promise<void>;
}

export default function LoginPage({ onLogin }: Props) {
  const [form] = Form.useForm();

  return (
    <div className="login-wrap">
      <Card className="login-card" bordered={false}>
        <Title level={2}>Fast Windy 管理平台</Title>
        <Text type="secondary">系统账号登录</Text>
        <Form layout="vertical" form={form} initialValues={{ username: 'admin', password: 'admin123' }}>
          <Form.Item name="username" label="账号" rules={[{ required: true, message: '请输入账号' }]}>
            <Input size="large" prefix={<UserOutlined />} />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password size="large" />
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
        <Text type="secondary" className="login-tip">默认账号：admin / admin123</Text>
      </Card>
    </div>
  );
}
