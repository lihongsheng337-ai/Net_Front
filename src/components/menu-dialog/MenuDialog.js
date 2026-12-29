import { getMuneTree, getMenuDetail, saveMenu } from '../../api/menu.js';
import dialogHtml from './MenuDialog.html?raw';

export function initMenuDialog(onSaved) {
  const dialog = $(dialogHtml).appendTo('body');
  const form = dialog.find('form');
  const fields = form[0].elements;
  const saveBtn = form.find('button[type="submit"]');
  let currentMenuId = null;

  dialog.dialog({
    width: 420,
    closed: true,
    modal: true,
    onBeforeClose: function () {
      return !saveBtn.prop('disabled');
    }
  });

  form.on('submit', async function (event) {
    event.preventDefault();

    const title = fields.MenuTitle.value.trim();
    if (!title) {
      alert('请输入菜单标题');
      return;
    }

    const isEdit = currentMenuId !== null;
    const menuUrl = fields.MenuUrl.value.trim();
    if (fields.MenuType.value === '1' && !menuUrl) {
      alert('菜单的功能路径不能为空');
      fields.MenuUrl.focus();
      return;
    }

    const request = {
      MenuTitle: title,
      MenuUrl: menuUrl,
      MenuDisabled: fields.MenuDisabled.value,
      MenuDescribe: fields.MenuDescribe.value,
      Sign: isEdit ? 0 : 1
    };

    if (isEdit) {
      request.MenuId = currentMenuId;
    } else {
      request.MenuType = fields.MenuType.value;
      request.MenuFatherId = fields.MenuFatherId.value || null;
    }

    saveBtn.prop('disabled', true);
    try {
      await saveMenu(request);
    } catch (error) {
      console.error('保存菜单失败', error);
      alert(error.responseJSON?.message ?? '保存菜单失败，请重试');
      return;
    } finally {
      saveBtn.prop('disabled', false);
    }

    dialog.dialog('close');
    onSaved(isEdit);
  });

  return async function openMenuDialog(menuId = null, parentMenu = null) {
  const isEdit = menuId !== null;
  currentMenuId = menuId;
  form[0].reset();

  const parentSelect = fields.MenuFatherId;
  parentSelect.replaceChildren(new Option('顶级菜单', ''));
  parentSelect.disabled = true;
  fields.MenuType.disabled = isEdit;

  if (isEdit) {
    const detail = await getMenuDetail(menuId);
    fields.MenuTitle.value = detail.MenuTitle ?? '';
    fields.MenuUrl.value = detail.MenuUrl ?? '';
    fields.MenuDescribe.value = detail.MenuDescribe ?? '';
    fields.MenuType.value = String(detail.MenuType ?? '').trim();
    fields.MenuDisabled.value = String(detail.MenuDisabled ?? '').trim();

    if (detail.MenuFatherTitle) {
      parentSelect.replaceChildren(
        new Option(detail.MenuFatherTitle, detail.MenuFatherId)
      );
    }
  } else if (parentMenu) {
    parentSelect.replaceChildren(
      new Option(parentMenu.MenuTitle, parentMenu.MenuId)
    );
  }

  dialog.dialog('setTitle', isEdit ? '修改菜单' : '新增菜单');
  dialog.dialog('open');
};
}
