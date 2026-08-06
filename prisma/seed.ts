import '../src/config/env';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password';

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

  const adminPasswordHash = await hashPassword('admin123');
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      password: adminPasswordHash,
      nickname: '系统管理员',
      roleId: adminRole.id,
      deptId: itDept.id,
      status: 0,
    },
    create: {
      username: 'admin',
      password: adminPasswordHash,
      nickname: '系统管理员',
      roleId: adminRole.id,
      deptId: itDept.id,
      status: 0,
    },
  });
  await prisma.userPost.deleteMany({ where: { userId: adminUser.id } });
  await prisma.userPost.createMany({
    data: [{ userId: adminUser.id, postId: postDev.id }, { userId: adminUser.id, postId: postOps.id }],
    skipDuplicates: true,
  });

  const opsPasswordHash = await hashPassword('ops123456');
  const opsUser = await prisma.user.upsert({
    where: { username: 'ops' },
    update: {
      password: opsPasswordHash,
      nickname: '运维专员',
      roleId: opsRole.id,
      deptId: itDept.id,
      status: 0,
    },
    create: {
      username: 'ops',
      password: opsPasswordHash,
      nickname: '运维专员',
      roleId: opsRole.id,
      deptId: itDept.id,
      status: 0,
    },
  });
  await prisma.userPost.deleteMany({ where: { userId: opsUser.id } });
  await prisma.userPost.createMany({
    data: [{ userId: opsUser.id, postId: postOps.id }],
    skipDuplicates: true,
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

  const menuMonitor = await prisma.menu.upsert({
    where: { id: 20 },
    update: {
      name: '系统监控',
      path: '/monitor',
      sort: 2,
      icon: 'MonitorOutlined',
      type: 0,
    },
    create: {
      id: 20,
      name: '系统监控',
      path: '/monitor',
      component: 'LAYOUT',
      icon: 'MonitorOutlined',
      sort: 2,
      type: 0,
    },
  });

  const menuTool = await prisma.menu.upsert({
    where: { id: 30 },
    update: {
      name: '系统工具',
      path: '/tool',
      sort: 3,
      icon: 'ToolOutlined',
      type: 0,
    },
    create: {
      id: 30,
      name: '系统工具',
      path: '/tool',
      component: 'LAYOUT',
      icon: 'ToolOutlined',
      sort: 3,
      type: 0,
    },
  });

  const menuItems = [
    { id: 2, parentId: menuSystem.id, name: '用户管理', path: '/system/users', component: 'users', sort: 1, type: 1 },
    { id: 3, parentId: menuSystem.id, name: '部门管理', path: '/system/departments', component: 'departments', sort: 2, type: 1 },
    { id: 4, parentId: menuSystem.id, name: '岗位管理', path: '/system/posts', component: 'posts', sort: 3, type: 1 },
    { id: 5, parentId: menuSystem.id, name: '菜单管理', path: '/system/menus', component: 'menus', sort: 4, type: 1 },
    { id: 6, parentId: menuSystem.id, name: '角色管理', path: '/system/roles', component: 'roles', sort: 5, type: 1 },
    { id: 10, parentId: menuMonitor.id, name: '操作日志', path: '/system/operate-logs', component: 'operateLogs', sort: 1, type: 1 },
    { id: 11, parentId: menuMonitor.id, name: '登录日志', path: '/system/login-logs', component: 'loginLogs', sort: 2, type: 1 },
    { id: 12, parentId: menuMonitor.id, name: '在线用户', path: '/system/online-users', component: 'onlineUsers', sort: 3, type: 1 },
    { id: 13, parentId: menuMonitor.id, name: '定时任务', path: '/system/jobs', component: 'jobs', sort: 4, type: 1 },
    { id: 7, parentId: menuTool.id, name: '字典管理', path: '/system/dicts', component: 'dicts', sort: 1, type: 1 },
    { id: 8, parentId: menuTool.id, name: '参数管理', path: '/system/configs', component: 'configs', sort: 2, type: 1 },
    { id: 9, parentId: menuTool.id, name: '通知公告', path: '/system/notices', component: 'notices', sort: 3, type: 1 },
  ];

  const buttonItems = [
    // 用户管理 (id: 2)
    { id: 101, parentId: 2, name: '用户查询', perms: 'system:user:list', sort: 1, type: 2 },
    { id: 102, parentId: 2, name: '用户新增', perms: 'system:user:add', sort: 2, type: 2 },
    { id: 103, parentId: 2, name: '用户修改', perms: 'system:user:edit', sort: 3, type: 2 },
    { id: 104, parentId: 2, name: '用户删除', perms: 'system:user:delete', sort: 4, type: 2 },
    { id: 105, parentId: 2, name: '重置密码', perms: 'system:user:resetPassword', sort: 5, type: 2 },

    // 部门管理 (id: 3)
    { id: 106, parentId: 3, name: '部门查询', perms: 'system:dept:list', sort: 1, type: 2 },
    { id: 107, parentId: 3, name: '部门新增', perms: 'system:dept:add', sort: 2, type: 2 },
    { id: 108, parentId: 3, name: '部门修改', perms: 'system:dept:edit', sort: 3, type: 2 },
    { id: 109, parentId: 3, name: '部门删除', perms: 'system:dept:delete', sort: 4, type: 2 },

    // 岗位管理 (id: 4)
    { id: 110, parentId: 4, name: '岗位查询', perms: 'system:post:list', sort: 1, type: 2 },
    { id: 111, parentId: 4, name: '岗位新增', perms: 'system:post:add', sort: 2, type: 2 },
    { id: 112, parentId: 4, name: '岗位修改', perms: 'system:post:edit', sort: 3, type: 2 },
    { id: 113, parentId: 4, name: '岗位删除', perms: 'system:post:delete', sort: 4, type: 2 },

    // 菜单管理 (id: 5)
    { id: 114, parentId: 5, name: '菜单查询', perms: 'system:menu:list', sort: 1, type: 2 },
    { id: 115, parentId: 5, name: '菜单新增', perms: 'system:menu:add', sort: 2, type: 2 },
    { id: 116, parentId: 5, name: '菜单修改', perms: 'system:menu:edit', sort: 3, type: 2 },
    { id: 117, parentId: 5, name: '菜单删除', perms: 'system:menu:delete', sort: 4, type: 2 },

    // 角色管理 (id: 6)
    { id: 118, parentId: 6, name: '角色查询', perms: 'system:role:list', sort: 1, type: 2 },
    { id: 119, parentId: 6, name: '角色新增', perms: 'system:role:add', sort: 2, type: 2 },
    { id: 120, parentId: 6, name: '角色修改', perms: 'system:role:edit', sort: 3, type: 2 },
    { id: 121, parentId: 6, name: '角色删除', perms: 'system:role:delete', sort: 4, type: 2 },
    { id: 122, parentId: 6, name: '角色授权', perms: 'system:role:auth', sort: 5, type: 2 },

    // 字典管理 (id: 7)
    { id: 123, parentId: 7, name: '字典查询', perms: 'system:dict:list', sort: 1, type: 2 },
    { id: 124, parentId: 7, name: '字典新增', perms: 'system:dict:add', sort: 2, type: 2 },
    { id: 125, parentId: 7, name: '字典修改', perms: 'system:dict:edit', sort: 3, type: 2 },
    { id: 126, parentId: 7, name: '字典删除', perms: 'system:dict:delete', sort: 4, type: 2 },

    // 参数管理 (id: 8)
    { id: 127, parentId: 8, name: '参数查询', perms: 'system:config:list', sort: 1, type: 2 },
    { id: 128, parentId: 8, name: '参数新增', perms: 'system:config:add', sort: 2, type: 2 },
    { id: 129, parentId: 8, name: '参数修改', perms: 'system:config:edit', sort: 3, type: 2 },
    { id: 130, parentId: 8, name: '参数删除', perms: 'system:config:delete', sort: 4, type: 2 },

    // 通知公告 (id: 9)
    { id: 131, parentId: 9, name: '通知查询', perms: 'system:notice:list', sort: 1, type: 2 },
    { id: 132, parentId: 9, name: '通知新增', perms: 'system:notice:add', sort: 2, type: 2 },
    { id: 133, parentId: 9, name: '通知修改', perms: 'system:notice:edit', sort: 3, type: 2 },
    { id: 134, parentId: 9, name: '通知删除', perms: 'system:notice:delete', sort: 4, type: 2 },

    // 操作日志 (id: 10)
    { id: 135, parentId: 10, name: '日志查询', perms: 'system:operateLog:list', sort: 1, type: 2 },
    { id: 136, parentId: 10, name: '日志删除', perms: 'system:operateLog:delete', sort: 2, type: 2 },

    // 登录日志 (id: 11)
    { id: 137, parentId: 11, name: '登录查询', perms: 'system:loginLog:list', sort: 1, type: 2 },
    { id: 138, parentId: 11, name: '登录删除', perms: 'system:loginLog:delete', sort: 2, type: 2 },

    // 在线用户 (id: 12)
    { id: 139, parentId: 12, name: '强退用户', perms: 'system:onlineUser:logout', sort: 1, type: 2 },

    // 定时任务 (id: 13)
    { id: 140, parentId: 13, name: '任务查询', perms: 'system:job:list', sort: 1, type: 2 },
    { id: 141, parentId: 13, name: '任务新增', perms: 'system:job:add', sort: 2, type: 2 },
    { id: 142, parentId: 13, name: '任务修改', perms: 'system:job:edit', sort: 3, type: 2 },
    { id: 143, parentId: 13, name: '任务删除', perms: 'system:job:delete', sort: 4, type: 2 },
    { id: 144, parentId: 13, name: '状态修改', perms: 'system:job:changeStatus', sort: 5, type: 2 },
    { id: 145, parentId: 13, name: '立即执行', perms: 'system:job:run', sort: 6, type: 2 },
  ];

  const allMenusToCreate = [...menuItems, ...buttonItems];

  for (const item of allMenusToCreate) {
    await prisma.menu.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }

  // 自动将 Menu 表中的全部按钮权限同步写入 Permission 表，保持 100% 一致
  const allPermissionIds: number[] = [];
  for (const btn of buttonItems) {
    if (btn.perms) {
      const created = await prisma.permission.upsert({
        where: { code: btn.perms },
        update: { name: btn.name },
        create: {
          name: btn.name,
          code: btn.perms,
        },
      });
      allPermissionIds.push(created.id);
    }
  }

  await prisma.rolePermission.deleteMany({ where: { roleId: adminRole.id } });
  await prisma.rolePermission.createMany({
    data: allPermissionIds.map((permissionId) => ({ roleId: adminRole.id, permissionId })),
    skipDuplicates: true,
  });
  await prisma.roleMenu.deleteMany({ where: { roleId: adminRole.id } });
  await prisma.roleMenu.createMany({
    data: [menuSystem.id, menuMonitor.id, menuTool.id, ...allMenusToCreate.map((v) => v.id)].map((menuId) => ({ roleId: adminRole.id, menuId })),
    skipDuplicates: true,
  });

  await prisma.rolePermission.deleteMany({ where: { roleId: opsRole.id } });
  await prisma.rolePermission.createMany({
    data: allPermissionIds.slice(0, 10).map((permissionId) => ({ roleId: opsRole.id, permissionId })),
    skipDuplicates: true,
  });
  await prisma.roleMenu.deleteMany({ where: { roleId: opsRole.id } });
  await prisma.roleMenu.createMany({
    data: [1, 20, 2, 10, 11, 12, 13, 101, 135, 137, 139, 140].map((menuId) => ({ roleId: opsRole.id, menuId })),
    skipDuplicates: true,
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

  await prisma.sysJob.upsert({
    where: { id: 3 },
    update: {
      name: '日志定期清理',
      group: 'SYSTEM',
      invokeTarget: 'logCleanup',
      cronExpression: '0 2 * * *',
      status: 0,
      remark: '每天凌晨 2 点自动清理 180 天前的操作日志与登录日志',
    },
    create: {
      id: 3,
      name: '日志定期清理',
      group: 'SYSTEM',
      invokeTarget: 'logCleanup',
      cronExpression: '0 2 * * *',
      status: 0,
      remark: '每天凌晨 2 点自动清理 180 天前的操作日志与登录日志',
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
