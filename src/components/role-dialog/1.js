import { getRoleDetail, saveRole } from '../../api/role.js';
import dialogHtml from './RoleDialog.html?raw';

export function initRoleDialog(onSaved) {
  const dialog = $(dialogHtml).appendTo('body');

  // EasyUI 初始化后会把 name 移到生成的隐藏输入框上，
  // 所以在 parser 解析前先保存这些原始表单控件的引用。
  const form = dialog.find('form');
  const titleBox = dialog.find('input[name="RoleTitle"]');
  const disabledBox = dialog.find('select[name="RoleDisabled"]');
  const describeBox = dialog.find('input[name="RoleDescribe"]');
  const saveBtn = dialog.find('#saveRoleBtn');

  $.parser.parse(dialog[0]);

  let mode = 'add';
  let currentRoleId = null;
  let saving = false;

  dialog.dialog({
    title: '角色',
    width: 420,
    closed: true,
    modal: true,
    onBeforeClose: function () {
      return !saving;
    }
  });

  function normalizeCode(value, fallback) {
    const text = String(value ?? '').trim();
    return text === '0' || text === '1' ? text : fallback;
  }

  function getErrorMessage(error, fallback) {
    const data = error?.responseJSON;
    if (typeof data === 'string' && data.trim() !== '') {
      return data;
    }
    const message = data?.message ?? data?.Message ?? data?.ExceptionMessage;
    if (message) {
      return String(message);
    }
    if (error?.responseText) {
      return error.responseText;
    }
    return fallback;
  }

  async function save() {
    if (saving) {
      return;
    }

    const title = titleBox.textbox('getValue').trim();
    const disabled = disabledBox.combobox('getValue');
    const describe = describeBox.textbox('getValue');

    // 前端判空；后端保存接口也会再校验
    if (title === '') {
      $.messager.alert('提示', '请输入角色名称', 'warning');
      return;
    }
    if (disabled !== '0' && disabled !== '1') {
      $.messager.alert('提示', '请选择角色状态', 'warning');
      return;
    }

    saving = true;
    saveBtn.linkbutton('disable');
    let result = null;
    let saved = false;

    try {
      const request = {
        // 新增时为空，让后端生成 RoleId
        RoleId: mode === 'edit' ? currentRoleId : undefined,
        RoleTitle: title,
        RoleDisabled: disabled,
        RoleDescribe: describe,
        Sign: mode === 'edit' ? 0 : 1
      };

      // 保存、判空、名称查重都由后端 save 接口负责
      result = await saveRole(request);
      saved = true;
    } catch (error) {
      console.error('保存角色失败', error);
      $.messager.alert('提示', getErrorMessage(error, '保存失败，请重试'), 'error');
    } finally {
      saving = false;
      saveBtn.linkbutton('enable');
    }

    if (!saved) {
      return;
    }

    dialog.dialog('close');
    $.messager.show({
      title: '提示',
      msg: result?.message ?? (mode === 'add' ? '新增成功' : '修改成功'),
      timeout: 2000
    });
    if (typeof onSaved === 'function') {
      onSaved(mode);
    }
  }

  saveBtn.on('click', save);

  function openAdd() {
    mode = 'add';
    currentRoleId = null;

    form.form('clear');
    dialog.dialog('setTitle', '新增角色');
    titleBox.textbox('setValue', '');
    disabledBox.combobox('setValue', '0');
    describeBox.textbox('setValue', '');
    form.form('resetValidation');
    dialog.dialog('open');
  }

  async function openEdit(roleId) {
    const detail = await getRoleDetail(roleId);
    if (!detail) {
      throw new Error('未找到角色');
    }

    mode = 'edit';
    currentRoleId = roleId;

    form.form('clear');
    dialog.dialog('setTitle', '修改角色');
    titleBox.textbox('setValue', detail.RoleTitle ?? '');
    disabledBox.combobox('setValue', normalizeCode(detail.RoleDisabled, '0'));
    describeBox.textbox('setValue', detail.RoleDescribe ?? '');
    form.form('resetValidation');
    dialog.dialog('open');
  }

  return {
    openAdd: openAdd,
    openEdit: openEdit
  };
}