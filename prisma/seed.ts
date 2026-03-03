import '../src/config/env';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const rootDept = await prisma.department.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: '总公司',
      sort: 1,
      leader: '总经理',
      status: 0,
    },
  });

  const itDept = await prisma.department.upsert({
    where: { id: 2 },
    update: {},
    create: {
      id: 2,
      parentId: rootDept.id,
      name: '技术中心',
      sort: 2,
      leader: '技术负责人',
      status: 0,
    },
  });

  const adminRole = await prisma.role.upsert({
    where: { code: 'ADMIN' },
    update: {},
    create: {
      name: '超级管理员',
      code: 'ADMIN',
      sort: 1,
      status: 0,
    },
  });

  const opsRole = await prisma.role.upsert({
    where: { code: 'OPS' },
    update: {},
    create: {
      name: '运维管理员',
      code: 'OPS',
      sort: 2,
      status: 0,
    },
  });

  const postDev = await prisma.post.upsert({
    where: { code: 'DEV_ENGINEER' },
    update: {},
    create: {
      code: 'DEV_ENGINEER',
      name: '开发工程师',
      sort: 1,
      status: 0,
    },
  });

  const postOps = await prisma.post.upsert({
    where: { code: 'OPS_ENGINEER' },
    update: {},
    create: {
      code: 'OPS_ENGINEER',
      name: '运维工程师',
      sort: 2,
      status: 0,
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      nickname: '系统管理员',
      roleId: adminRole.id,
      deptId: itDept.id,
      status: 0,
    },
    create: {
      username: 'admin',
      password: 'admin123',
      nickname: '系统管理员',
      roleId: adminRole.id,
      deptId: itDept.id,
      status: 0,
      posts: {
        connect: [{ id: postDev.id }, { id: postOps.id }],
      },
    },
  });

  await prisma.user.upsert({
    where: { username: 'ops' },
    update: {
      nickname: '运维专员',
      roleId: opsRole.id,
      deptId: itDept.id,
      status: 0,
    },
    create: {
      username: 'ops',
      password: 'ops123456',
      nickname: '运维专员',
      roleId: opsRole.id,
      deptId: itDept.id,
      status: 0,
      posts: {
        connect: [{ id: postOps.id }],
      },
    },
  });

  const permissions = [
    { name: '用户查询', code: 'system:user:list', path: '/api/system/users', method: 'GET' },
    { name: '用户新增', code: 'system:user:add', path: '/api/system/users', method: 'POST' },
    { name: '角色查询', code: 'system:role:list', path: '/api/system/roles', method: 'GET' },
    { name: '菜单查询', code: 'system:menu:list', path: '/api/system/menus', method: 'GET' },
    { name: '任务查询', code: 'system:job:list', path: '/api/system/jobs', method: 'GET' },
  ];

  const permissionIds: number[] = [];
  for (const perm of permissions) {
    const created = await prisma.permission.upsert({
      where: { code: perm.code },
      update: {
        name: perm.name,
        path: perm.path,
        method: perm.method,
      },
      create: {
        ...perm,
      },
    });
    permissionIds.push(created.id);
  }

  const menuSystem = await prisma.menu.upsert({
    where: { id: 1 },
    update: {
      name: '系统管理',
      path: '/system',
      sort: 1,
      icon: 'SettingOutlined',
      type: 0,
    },
    create: {
      id: 1,
      name: '系统管理',
      path: '/system',
      component: 'LAYOUT',
      icon: 'SettingOutlined',
      sort: 1,
      type: 0,
    },
  });

  const menuItems = [
    { id: 2, parentId: menuSystem.id, name: '用户管理', path: '/system/users', component: 'users', sort: 1, type: 1 },
    { id: 3, parentId: menuSystem.id, name: '部门管理', path: '/system/departments', component: 'departments', sort: 2, type: 1 },
    { id: 4, parentId: menuSystem.id, name: '岗位管理', path: '/system/posts', component: 'posts', sort: 3, type: 1 },
    { id: 5, parentId: menuSystem.id, name: '菜单管理', path: '/system/menus', component: 'menus', sort: 4, type: 1 },
    { id: 6, parentId: menuSystem.id, name: '角色管理', path: '/system/roles', component: 'roles', sort: 5, type: 1 },
    { id: 7, parentId: menuSystem.id, name: '字典管理', path: '/system/dicts', component: 'dicts', sort: 6, type: 1 },
    { id: 8, parentId: menuSystem.id, name: '参数管理', path: '/system/configs', component: 'configs', sort: 7, type: 1 },
    { id: 9, parentId: menuSystem.id, name: '通知公告', path: '/system/notices', component: 'notices', sort: 8, type: 1 },
    { id: 10, parentId: menuSystem.id, name: '操作日志', path: '/system/operate-logs', component: 'operateLogs', sort: 9, type: 1 },
    { id: 11, parentId: menuSystem.id, name: '登录日志', path: '/system/login-logs', component: 'loginLogs', sort: 10, type: 1 },
    { id: 12, parentId: menuSystem.id, name: '在线用户', path: '/system/online-users', component: 'onlineUsers', sort: 11, type: 1 },
    { id: 13, parentId: menuSystem.id, name: '定时任务', path: '/system/jobs', component: 'jobs', sort: 12, type: 1 },
  ];

  for (const item of menuItems) {
    await prisma.menu.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }

  await prisma.role.update({
    where: { id: adminRole.id },
    data: {
      permissions: { set: permissionIds.map((id) => ({ id })) },
      menus: { set: [menuSystem.id, ...menuItems.map((v) => v.id)].map((id) => ({ id })) },
    },
  });

  await prisma.role.update({
    where: { id: opsRole.id },
    data: {
      permissions: { set: permissionIds.slice(0, 3).map((id) => ({ id })) },
      menus: { set: [1, 2, 10, 11, 12, 13].map((id) => ({ id })) },
    },
  });

  const dictGender = await prisma.dictType.upsert({
    where: { type: 'sys_user_sex' },
    update: { name: '用户性别', status: 0 },
    create: { name: '用户性别', type: 'sys_user_sex', status: 0 },
  });

  const dictStatus = await prisma.dictType.upsert({
    where: { type: 'sys_common_status' },
    update: { name: '系统状态', status: 0 },
    create: { name: '系统状态', type: 'sys_common_status', status: 0 },
  });

  const dictDataList = [
    { dictTypeId: dictGender.id, label: '男', value: '0', sort: 1, listClass: 'primary', isDefault: true, status: 0 },
    { dictTypeId: dictGender.id, label: '女', value: '1', sort: 2, listClass: 'success', isDefault: false, status: 0 },
    { dictTypeId: dictStatus.id, label: '正常', value: '0', sort: 1, listClass: 'success', isDefault: true, status: 0 },
    { dictTypeId: dictStatus.id, label: '停用', value: '1', sort: 2, listClass: 'danger', isDefault: false, status: 0 },
  ];

  for (const item of dictDataList) {
    await prisma.dictData.upsert({
      where: {
        id: item.dictTypeId * 100 + item.sort,
      },
      update: item,
      create: {
        id: item.dictTypeId * 100 + item.sort,
        ...item,
      },
    });
  }

  await prisma.config.upsert({
    where: { key: 'sys.account.defaultPassword' },
    update: { value: '123456', remark: '用户默认密码' },
    create: {
      name: '用户默认密码',
      key: 'sys.account.defaultPassword',
      value: '123456',
      type: 0,
      remark: '用户默认密码',
    },
  });

  await prisma.notice.upsert({
    where: { id: 1 },
    update: {
      title: '系统上线公告',
      content: '欢迎使用 Fast Windy 管理平台。',
      type: 1,
      status: 0,
    },
    create: {
      id: 1,
      title: '系统上线公告',
      content: '欢迎使用 Fast Windy 管理平台。',
      type: 1,
      status: 0,
    },
  });

  await prisma.sysJob.upsert({
    where: { id: 1 },
    update: {
      name: '在线会话清理',
      group: 'SYSTEM',
      invokeTarget: 'sessionCleanup',
      cronExpression: '*/5 * * * *',
      status: 0,
      remark: '每 5 分钟清理超过 30 分钟未活跃会话',
    },
    create: {
      id: 1,
      name: '在线会话清理',
      group: 'SYSTEM',
      invokeTarget: 'sessionCleanup',
      cronExpression: '*/5 * * * *',
      status: 0,
      remark: '每 5 分钟清理超过 30 分钟未活跃会话',
    },
  });

  await prisma.sysJob.upsert({
    where: { id: 2 },
    update: {
      name: 'Hello 任务',
      group: 'DEMO',
      invokeTarget: 'helloTask',
      cronExpression: '*/10 * * * *',
      status: 1,
      remark: '演示任务，默认暂停',
    },
    create: {
      id: 2,
      name: 'Hello 任务',
      group: 'DEMO',
      invokeTarget: 'helloTask',
      cronExpression: '*/10 * * * *',
      status: 1,
      remark: '演示任务，默认暂停',
    },
  });

  console.log('Seed data created successfully. admin=', adminUser.username);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
