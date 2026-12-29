import rolePageHtml from './RolePage.html?raw';
import './RolePage.css';
import { initRoleDialog } from '../../components/role-dialog/RoleDialog.js';
import { initRoleMenuTree } from './RoleMenuTree.js';
import { bindRoleMenus, deleteRole, getRoleBoundMenus, getRolePage } from '../../api/role.js';

export function initRolePage(page) {
  page.html(rolePageHtml);
  $.parser.parse(page[0]);

  // 定义变量
  const roleGrid = page.find('#roleGrid');
  const addBtn = page.find('#addRoleBtn');
  const editBtn = page.find('#editRoleBtn');
  const deleteBtn = page.find('#deleteRoleBtn');
  const bindMenuBtn = page.find('#bindRoleMenuBtn');
  const menuStatus = page.find('#roleMenuStatus');
  const searchBtn = page.find('#searchRoleBtn');

  let activeRoleId = null;          // 当前选中的角色
  let bindingsReady = false;        // 当前角色的绑定菜单是否已加载并渲染完成
  let hadBoundMenus = false;        // 当前角色原来是否已经绑定过菜单
  let savingBindings = false;       // 是否正在保存绑定
  let bindingRequestVersion = 0;    // 请求版本号，防止快速切换角色时旧响应覆盖新结果

   // 加载绑定或保存期间，禁止用户勾选
  function canCheckMenu() {
    return bindingsReady && !savingBindings;
  }

  // 每次刷新页面都会重新加载菜单树
  let treeReady = initRoleMenuTree(page, canCheckMenu);
  bindMenuBtn.linkbutton('disable');

  // 初始化新增/修改共用弹窗
  const roleDialog = initRoleDialog(function (mode) {
    if (mode === 'add') {
      roleGrid.datagrid('load');      // 新增后回到第一页
    } else {
      roleGrid.datagrid('reload');    // 修改后刷新当前页
    }
  });

  // 配置角色分页表格
  roleGrid.datagrid({
    loader: function (params, success, error) {
      // 调用后端的数据库分页接口
      getRolePage(params.page || 1, params.rows || 5)
        .done(function (result) {
          success({
            total: result?.Total ?? 0,
            rows: result?.RoleItems ?? []
          });
        })
        .fail(error);
    },
    // 列表加载成功后清空旧选择，右侧也恢复为未选择状态
    onLoadSuccess: function () {
      roleGrid.datagrid('clearSelections');
      refreshBoundMenus();
    },
    // 单击角色行，加载这个角色已经绑定的菜单
    onClickRow: function (_index, role) {
      refreshBoundMenus(role);
    },
    onLoadError: function () {
      console.error('加载角色列表失败', arguments[0]);
      $.messager.alert('提示', '加载角色列表失败，请稍后重试', 'error');
    }
  });

  // 加载第一页
  roleGrid.datagrid('load');

    // 刷新角色页面：重新查询角色分页列表，并重新查询菜单树
  function refreshRolePage() {
    // 让上次还没返回的绑定查询失效，避免旧结果覆盖刷新后的状态
    bindingRequestVersion++;
    activeRoleId = null;
    bindingsReady = false;
    hadBoundMenus = false;
    bindMenuBtn.linkbutton('disable');

    // 重新请求菜单，替换旧的 zTree，已删除的菜单就不会残留在角色页面
    treeReady = initRoleMenuTree(page, canCheckMenu);

    // 重新调用角色分页接口；成功后 onLoadSuccess 会清空选择并恢复右侧状态
    roleGrid.datagrid('load');
  }

  // 根据选中的角色读取并勾选已绑定菜单
  async function refreshBoundMenus(selectedRole) {
    const roleId = selectedRole ? selectedRole.RoleId : null;

    // 同一个角色且已经加载完成，就不重复请求
    if (bindingsReady && normalizeId(roleId) === normalizeId(activeRoleId)) {
      return;
    }

    const version = ++bindingRequestVersion;
    activeRoleId = roleId;
    bindingsReady = false;
    hadBoundMenus = false;
    bindMenuBtn.linkbutton('disable');

    const currentTree = $.fn.zTree.getZTreeObj('roleMenuTree');
    if (currentTree) {
      currentTree.checkAllNodes(false);
    }

    menuStatus.text(roleId ? '正在加载角色菜单…' : '请单击一个角色行查看已绑定菜单');

    try {
      const [tree, boundMenus] = await Promise.all([
        treeReady,
        roleId ? getRoleBoundMenus(roleId) : []
      ]);

      // 用户已经点了别的角色，这次旧请求的结果就不要再渲染了
      if (version !== bindingRequestVersion) {
        return;
      }
      if (!tree) {
        menuStatus.text('加载菜单失败，请刷新页面后重试');
        return;
      }
      if (!roleId) {
        return;
      }

      const boundIds = new Set((boundMenus || []).map(function (item) {
        const id = item && typeof item === 'object' ? item.MenuId : item;
        return normalizeId(id);
      }));

      for (const node of tree.transformToArray(tree.getNodes())) {
        if (boundIds.has(normalizeId(node.MenuId))) {
          // 参数 false 表示渲染时不要触发父子联动，数据库绑定了哪些就勾选哪些
          tree.checkNode(node, true, false, false);
        }
      }

      hadBoundMenus = boundIds.size > 0;
      bindingsReady = true;
      bindMenuBtn.linkbutton(savingBindings ? 'disable' : 'enable');
      menuStatus.text(tree.getNodes().length === 0 ? '暂无菜单' : '');
    } catch (error) {
      if (version === bindingRequestVersion) {
        console.error('查询角色菜单绑定失败', error);
        menuStatus.text(getErrorMessage(error, '加载绑定失败，请重新选择角色'));
      }
    }
  }

  // 点击新增按钮
  addBtn.on('click', function () {
    roleDialog.openAdd();
  });

  // 点击修改按钮
  editBtn.on('click', async function () {
    const role = roleGrid.datagrid('getSelected');
    if (!role) {
      $.messager.alert('提示', '请选择需要修改的角色', 'warning');
      return;
    }

    editBtn.linkbutton('disable');
    try {
      await roleDialog.openEdit(role.RoleId);
    } catch (error) {
      console.error('获取角色详情失败', error);
      $.messager.alert('提示', getErrorMessage(error, '获取角色详情失败，请重试'), 'error');
    } finally {
      editBtn.linkbutton('enable');
    }
  });

  // 点击删除按钮
  deleteBtn.on('click', function () {
    const role = roleGrid.datagrid('getSelected');
    if (!role) {
      $.messager.alert('提示', '请选择需要删除的角色', 'warning');
      return;
    }

    const roleTitle = $('<span>').text(role.RoleTitle || '').html();
    const message = '确定删除角色「' + roleTitle + '」及其菜单绑定吗？';

    $.messager.confirm('确认删除', message, async function (confirmed) {
      if (!confirmed) {
        return;
      }

      deleteBtn.linkbutton('disable');
      try {
        const result = await deleteRole(role.RoleId);
        $.messager.show({
          title: '提示',
          msg: result?.message ?? '删除成功',
          timeout: 2000
        });
        // 重新加载后 onLoadSuccess 会清空选中行和右侧勾选
        roleGrid.datagrid('reload');
      } catch (error) {
        console.error('删除角色失败', error);
        $.messager.alert('提示', getErrorMessage(error, '删除失败，请重试'), 'error');
      } finally {
        deleteBtn.linkbutton('enable');
      }
    });
  });

  // 点击绑定菜单按钮：把当前勾选的完整菜单集合保存给当前角色
  bindMenuBtn.on('click', async function () {
    if (!bindingsReady || savingBindings) {
      return;
    }

    const roleId = activeRoleId;
    const tree = $.fn.zTree.getZTreeObj('roleMenuTree');
    if (!roleId) {
      $.messager.alert('提示', '请先选择一个角色行', 'warning');
      return;
    }
    if (!tree) {
      $.messager.alert('提示', '菜单树加载失败，请刷新页面后重试', 'error');
      return;
    }

    const menus = tree.getCheckedNodes(true).map(function (node) {
      return { MenuId: node.MenuId };
    });

    // 原来没有绑定过，现在一个也没勾，就不允许保存；
    // 原来绑定过、现在全取消，允许保存空集合来解除全部绑定。
    if (menus.length === 0 && !hadBoundMenus) {
      $.messager.alert('提示', '请选择需要绑定的菜单', 'warning');
      return;
    }

    savingBindings = true;
    bindMenuBtn.linkbutton('disable');
    let result = null;
    let saved = false;

    try {
      result = await bindRoleMenus(roleId, menus);

      if (result?.Success !== true) {
        $.messager.alert(
          '提示',
          result?.Message ?? result?.message ?? '保存菜单绑定失败，请重试',
          'error'
        );
        return;
      }

      saved = true;
    } catch (error) {
      console.error('保存菜单绑定失败', error);
      $.messager.alert('提示', getErrorMessage(error, '保存菜单绑定失败，请重试'), 'error');
    } finally {
      savingBindings = false;

      // 还在当前角色，就重新读取后台的绑定结果来渲染勾选状态
      if (normalizeId(activeRoleId) === normalizeId(roleId)) {
        bindingsReady = false;
        await refreshBoundMenus(roleGrid.datagrid('getSelected'));
      }

      bindMenuBtn.linkbutton(bindingsReady && !savingBindings ? 'enable' : 'disable');
    }

    if (saved) {
      $.messager.show({
        title: '提示',
        msg: result?.Message ?? result?.message ?? '保存成功',
        timeout: 2000
      });
    }
  });

  // 点击查询按钮：重新调用分页接口，从第一页刷新角色列表
  searchBtn.on('click', function () {
    roleGrid.datagrid('load');
  });


   return {
    resize: function () {
      roleGrid.datagrid('resize');
    },
    refresh: refreshRolePage
  };
}

function normalizeId(id) {
  return String(id ?? '').trim().toLowerCase();
}

function getErrorMessage(error, fallback) {
  const data = error?.responseJSON;

  // BadRequest("...") 这类响应可能是 JSON 字符串
  if (typeof data === 'string' && data.trim() !== '') {
    return data;
  }

  // 普通错误对象、Web API 默认异常对象
  if (data) {
    const message = data.Message ?? data.message ?? data.ExceptionMessage;
    if (message) {
      return String(message);
    }
    return JSON.stringify(data);
  }

  // 返回的不是 JSON 时，把原始文本拿出来
  if (error?.responseText) {
    return error.responseText;
  }

  return fallback;
}
