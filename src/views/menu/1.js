import { deleteMenu, getMenuPage, getMuneTree } from '../../api/menu.js';
import { initMenuDialog } from '../../components/menu-dialog/MenuDialog.js';
import menuPageHtml from './MenuPage.html?raw';
import './MenuPage.css';

export function initMenuPage(page) {
  page.html(menuPageHtml);
  $.parser.parse(page[0]);

  const menuGrid = page.find('#menuGrid');
  const addBtn = page.find('#addMenuBtn');
  const editBtn = page.find('#editMenuBtn');
  const deleteBtn = page.find('#deleteMenuBtn');

  const menuDialog = initMenuDialog(function () {
    menuGrid.treegrid('reload');
  });

  menuGrid.treegrid({
    loader: function (params, success, error) {
      getMenuPage(params.page || 1, params.rows || 10)
        .done(function (result) {
          success({
            total: result?.Total ?? 0,
            rows: result?.Rows ?? []
          });
        })
        .fail(error);
    },
    onLoadSuccess: function () {
      menuGrid.treegrid('expandAll');
    },
    onLoadError: function () {
      console.error('加载菜单列表失败', arguments[0]);
      $.messager.alert('提示', '加载菜单列表失败，请稍后重试', 'error');
    }
  });

  menuGrid.treegrid('load');

  addBtn.on('click', function () {
    const parentMenu = menuGrid.treegrid('getSelected');
    menuDialog.openAdd(parentMenu);
  });

  editBtn.on('click', async function () {
    const selected = menuGrid.treegrid('getSelected');
    if (!selected) {
      $.messager.alert('提示', '请选择需要修改的菜单', 'warning');
      return;
    }

    editBtn.linkbutton('disable');
    try {
      await menuDialog.openEdit(selected.MenuId);
    } catch (error) {
      console.error('获取菜单详情失败', error);
      $.messager.alert('提示', getErrorMessage(error, '获取菜单详情失败，请重试'), 'error');
    } finally {
      editBtn.linkbutton('enable');
    }
  });

  deleteBtn.on('click', async function () {
    const selected = menuGrid.treegrid('getSelected');
    if (!selected) {
      $.messager.alert('提示', '请选择需要删除的菜单', 'warning');
      return;
    }
    
    //数据校验部分
    deleteBtn.linkbutton('disable');
    try {
      const menus = (await getMuneTree()) || [];
      const selectedId = normalizeId(selected.MenuId);

      //遍历一整棵树,看看当前选择删除的节点是否有子节点
      const hasChildren = menus.some(function (menu) {
        return normalizeId(menu.MenuFatherId) === selectedId;
      });

      if (hasChildren) {
        $.messager.alert('提示', '请先删除该菜单下的子节点', 'warning');
        return;
      }
    } catch (error) {
      console.error('查询子菜单失败', error);
      $.messager.alert('提示', getErrorMessage(error, '查询子菜单失败，请重试'), 'error');
      return;
    } finally {
      deleteBtn.linkbutton('enable');
    }


    //调用后端接口执行删除逻辑部分
    $.messager.confirm('确认删除', '确定删除该菜单吗？', async function (confirmed) {
      if (!confirmed) {
        return;
      }

      deleteBtn.linkbutton('disable');
      try {
        const result = await deleteMenu(selected.MenuId);
        $.messager.show({
          title: '提示',
          msg: result?.message ?? '删除成功',
          timeout: 2000
        });
        menuGrid.treegrid('reload');
      } catch (error) {
        console.error('删除菜单失败', error);
        $.messager.alert('提示', getErrorMessage(error, '删除失败，请重试'), 'error');
      } finally {
        deleteBtn.linkbutton('enable');
      }
    });
  });

  return menuGrid;
}

function normalizeId(id) {
  return String(id ?? '').trim().toLowerCase();
}

function getErrorMessage(error, fallback) {
  const data = error?.responseJSON;
  return data?.message ?? data?.Message ?? fallback;
}