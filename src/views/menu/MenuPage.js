import menuPageHtml from './MenuPage.html?raw';
import './MenuPage.css';
import { deleteMenu, getMenuPage } from '../../api/menu.js';
import { initMenuDialog } from '../../components/menu-dialog/MenuDialog.js';

function formatText(value) {
  return $('<span>').text(value ?? '').html();
}

function collapseBranches(rows) {
  for (const row of rows) {
    if (row.children?.length) {
      row.state = 'closed';
      collapseBranches(row.children);
    }
  }
}

export function initMenuPage(page) {
  page.html(menuPageHtml);
  const buttons = page.find('.menu-toolbar > button').linkbutton();
  const menuGrid = page.find('#menuGrid');

  menuGrid.treegrid({
    idField: 'MenuId',
    treeField: 'MenuTitle',
    fitColumns: true,
    pagination: true,
    pageSize: 10,
    pageList: [10, 20, 50],
    onBeforeSelect: function () {
      return false;
    },
    columns: [[
      {
        field: 'menuSelect',
        title: '',
        width: 44,
        align: 'center',
        formatter: function (_value, row) {
          return $('<input>', {
            type: 'radio',
            name: 'menuChoice',
            value: row.MenuId,
            'aria-label': `选择菜单 ${row.MenuTitle}`
          }).prop('outerHTML');
        }
      },
      { field: 'MenuTitle', title: '菜单标题', width: 180, formatter: formatText },
      {
        field: 'MenuType',
        title: '菜单类型',
        width: 90,
        formatter: function (value) {
          const type = String(value ?? '').trim();
          if (type === '1') return '菜单';
          if (type === '0') return '按钮';
          return '未知';
        }
      },
      { field: 'MenuUrl', title: '功能路径', width: 180, formatter: formatText },
      {
        field: 'MenuDisabled',
        title: '是否禁用',
        width: 90,
        formatter: function (value) {
          const status = String(value ?? '').trim();
          if (status === '0') return '启用';
          if (status === '1') return '禁用';
          return '未知';
        }
      },
      { field: 'MenuDescribe', title: '菜单描述', width: 180, formatter: formatText }
    ]],
    loader: function (params, success, error) {
      getMenuPage(params.page, params.rows)
        .done(function (result) {
          collapseBranches(result.Rows);
          success({ total: result.Total, rows: result.Rows });
        })
        .fail(error);
    },
    onLoadError: function (xhr) {
      console.error('加载菜单失败', xhr.status);
    }
  });

  const menuPanel = menuGrid.treegrid('getPanel');
  let selectedRadio = null;

  menuPanel.on('click', 'input[name="menuChoice"]', function () {
    if (selectedRadio === this) {
      this.checked = false;
      selectedRadio = null;
      return;
    }
    selectedRadio = this;
  });

  const openMenuDialog = initMenuDialog(function (isEdit) {
    if (isEdit) {
      menuGrid.treegrid('reload');
    } else {
      menuGrid.treegrid('load', {});
    }
  });

  function getChosenMenu() {
    const menuId = menuPanel.find('input[name="menuChoice"]:checked:visible').val();
    return menuId ? menuGrid.treegrid('find', menuId) : null;
  }

  async function showMenuDialog(menuId, parentMenu = null) {
    buttons.linkbutton('disable');
    try {
      await openMenuDialog(menuId, parentMenu);
    } catch (error) {
      console.error('打开菜单表单失败', error);
      alert('加载表单数据失败，请重试');
    } finally {
      buttons.linkbutton('enable');
    }
  }

  page.find('#addMenuBtn').on('click', function () {
    showMenuDialog(null, getChosenMenu());
  });

  page.find('#editMenuBtn').on('click', function () {
    const menu = getChosenMenu();
    if (!menu) {
      alert('请选择需要修改的菜单');
      return;
    }
    showMenuDialog(menu.MenuId);
  });

  page.find('#deleteMenuBtn').on('click', async function () {
    const menu = getChosenMenu();
    if (!menu) {
      alert('请选择需要删除的菜单');
      return;
    }
    if (!confirm(`确定删除「${menu.MenuTitle}」吗？`)) {
      return;
    }

    buttons.linkbutton('disable');
    try {
      await deleteMenu(menu.MenuId);
      menuGrid.treegrid('load', {});
    } catch (error) {
      console.error('删除菜单失败', error);
      alert('删除菜单失败，请重试');
    } finally {
      buttons.linkbutton('enable');
    }
  });

  return menuGrid;
}