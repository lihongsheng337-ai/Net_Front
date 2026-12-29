import { bindRoleMenus, deleteRole, deleteRoles, getRoleBoundMenus, getRolePage } from '../../api/role.js';
import { initRoleEditDialog } from '../../components/role-edit-dialog/RoleEditDialog.js';
import rolePageHtml from './RolePage.html?raw';
import './RolePage.css';
import { initRoleAddDialog } from '../../components/role-add-dialog/RoleAddDialog.js';
import { initRoleMenuTree } from './RoleMenuTree.js';

export function initRolePage(page) {
  page.html(rolePageHtml);
  page.find('.toolbar > button').linkbutton();

  const roleGrid = page.find('#roleGrid');
  const editBtn = page.find('#editBtn');
  const bindMenuBtn = page.find('#bindMenuBtn');
  const menuStatus = page.find('#roleMenuStatus');
  let activeRoleId = null;
  let bindingsReady = false;
  let hadBoundMenus = false;
  let savingBindings = false;
  let bindingRequestVersion = 0;
  const treeReady = initRoleMenuTree(page, () => bindingsReady && !savingBindings);
  bindMenuBtn.linkbutton('disable');

  const openAddDialog = initRoleAddDialog(function () {
    roleGrid.datagrid('load');
  });

  page.find('#addBtn').on('click', openAddDialog);

  roleGrid.datagrid({
    pagination: true,
    fitColumns: true,
    pageSize: 5,
    pageList: [5, 10, 20],
    singleSelect: false,
    checkOnSelect: false,
    selectOnCheck: false,
    onClickRow: function (index) {
      roleGrid.datagrid('uncheckAll');
      roleGrid.datagrid('checkRow', index);
    },
    onCheck: refreshBoundMenus,
    onUncheck: refreshBoundMenus,
    onCheckAll: refreshBoundMenus,
    onUncheckAll: refreshBoundMenus,
    onLoadSuccess: function () {
      roleGrid.datagrid('clearChecked');
      refreshBoundMenus();
    },
    columns: [[
      { field: 'roleSelect', checkbox: true },
      { field: 'RoleTitle', title: '角色名称', width: 160 },
      {
        field: 'RoleDisabled',
        title: '角色状态',
        width: 240,
        formatter: function (value) {
          const status = String(value ?? '').trim();
          if (status === '0') return '启用';
          if (status === '1') return '禁用';
          return '未知';
        }
      },
      { field: 'RoleDescribe', title: '角色描述', width: 240 }
    ]],
    loader: function (params, success, error) {
      getRolePage(params.page, params.rows)
        .done(function (result) {
          success({ total: result.Total, rows: result.RoleItems });
        })
        .fail(error);
    }
  });

  function getSingleCheckedRole() {
    const roles = roleGrid.datagrid('getChecked');
    if (roles.length !== 1) {
      alert('请选择需要修改的角色');
      return null;
    }
    return roles[0];
  }

  async function refreshBoundMenus() {
    const roles = roleGrid.datagrid('getChecked');
    const roleId = roles.length === 1 ? roles[0].RoleId : null;
    if (bindingsReady && roleId === activeRoleId) {
      return;
    }

    const version = ++bindingRequestVersion;
    activeRoleId = roleId;
    bindingsReady = false;
    hadBoundMenus = false;
    bindMenuBtn.linkbutton('disable');
    const currentTree = $.fn.zTree.getZTreeObj('roleMenuTree');
    currentTree?.checkAllNodes(false);
    menuStatus.text(roleId ? '正在加载角色菜单…' : '请选择一个角色查看菜单绑定');

    try {
      const [tree, menuIds] = await Promise.all([
        treeReady,
        roleId ? getRoleBoundMenus(roleId) : []
      ]);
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

      const boundIds = new Set(menuIds.map(id => id.toLowerCase()));
      for (const node of tree.transformToArray(tree.getNodes())) {
        if (boundIds.has(node.MenuId.toLowerCase())) {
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
        menuStatus.text(error.responseJSON?.message ?? '加载绑定失败，请重新选择角色');
      }
    }
  }

  bindMenuBtn.on('click', async function () {
    if (!bindingsReady || savingBindings) {
      return;
    }
    const tree = $.fn.zTree.getZTreeObj('roleMenuTree');
    const menus = tree.getCheckedNodes(true).map(node => ({ MenuId: node.MenuId }));
    if (menus.length === 0 && !hadBoundMenus) {
      alert('至少选择一项菜单进行绑定');
      return;
    }

    const roleId = activeRoleId;
    savingBindings = true;
    bindMenuBtn.linkbutton('disable');
    try {
      await bindRoleMenus(roleId, menus);
    } catch (error) {
      console.error('保存菜单绑定失败', error);
      alert(error.responseJSON?.message ?? '保存菜单绑定失败，请重试');
    } finally {
      savingBindings = false;
      if (activeRoleId === roleId) {
        bindingsReady = false;
        await refreshBoundMenus();
      }
      bindMenuBtn.linkbutton(bindingsReady && !savingBindings ? 'enable' : 'disable');
    }
  });

  const openEditDialog = initRoleEditDialog(function () {
    roleGrid.datagrid('reload');
  });

  editBtn.on('click', async function () {
    const role = getSingleCheckedRole();
    if (!role) {
      return;
    }

    editBtn.linkbutton('disable');
    try {
      await openEditDialog(role.RoleId);
    } catch (error) {
      console.error('获取角色详情失败', error);
      alert('获取角色详情失败，请重试');
    } finally {
      editBtn.linkbutton('enable');
    }
  });

  const deleteBtn = page.find('#deleteBtn');
  deleteBtn.on('click', async function () {
    const roles = roleGrid.datagrid('getChecked');
    if (roles.length === 0) {
      alert('请选择需要删除的角色');
      return;
    }

    const confirmation = roles.length === 1
      ? `确定删除角色「${roles[0].RoleTitle}」及其菜单绑定吗？`
      : `确定删除选中的 ${roles.length} 个角色及其菜单绑定吗？`;
    if (!confirm(confirmation)) {
      return;
    }

    deleteBtn.linkbutton('disable');
    try {
      const result = roles.length === 1
        ? await deleteRole(roles[0].RoleId)
        : await deleteRoles(roles.map(role => role.RoleId));
      roleGrid.datagrid('load');
      alert(result?.message ?? '删除成功');
    } catch (error) {
      console.error('删除角色失败', error);
      alert(error.responseJSON?.message ?? '删除失败，请重试');
    } finally {
      deleteBtn.linkbutton('enable');
    }
  });

  return function resizeRoleGrid() {
    roleGrid.datagrid('resize');
  };
}
