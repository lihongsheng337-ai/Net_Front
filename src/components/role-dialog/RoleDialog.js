import dialogHtml from './RoleDialog.html?raw';
import { getRoleDetail,getRolePage,saveRole } from '../../api/role';


export function initRoleDialog(onSaved){
    const dialog = $(dialogHtml).appendTo('body');

    //在parser解析前保存原始表单控件的引用
    const form = dialog.find('form');
    const titleBox = dialog.find('input[name="RoleTitle"]');
    const disabledBox = dialog.find('select[name="RoleDisabled"]');
    const describeBox = dialog.find('input[name="RoleDescribe"]');
    const saveBtn = dialog.find('#saveRoleBtn');

    $.parser.parse(dialog[0]);
    let mode = 'add';
    let currentRoleId = null;
    let saving = false;

    //初始化表单
    dialog.dialog({
        title: '角色',
        width: 420,
        closed: true,
        modal: true,
        onBeforeClose: function () {
            return !saving;
    }
  });
    function normalizeId(id) {
    return String(id ?? '').trim().toLowerCase();
    }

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


    //点击保存按钮的逻辑
    async function save() {
      if (saving) {
          return;
      }
  
      const title = titleBox.textbox('getValue').trim();
      const disabled = disabledBox.combobox('getValue');
      const describe = describeBox.textbox('getValue');
  
      if (title === '') {
          $.messager.alert('提示', '请输入角色名称', 'warning');
          return;
      }
  
      if (disabled !== '1' && disabled !== '0') {
          $.messager.alert('提示', '请选择角色状态', 'warning');
          return;
      }
  
      saving = true;
      saveBtn.linkbutton('disable');
  
      let result = null;
      let saved = false;
  
      try {
          const request = {
              RoleId: mode === 'edit' ? currentRoleId : undefined,
              RoleTitle: title,
              RoleDescribe: describe,
              RoleDisabled: disabled,
              Sign: mode === 'edit' ? 0 : 1
          };
  
          result = await saveRole(request);
  
          // 后端返回 HTTP 200，但业务失败时 Success 为 false
          if (result?.Success !== true) {
              $.messager.alert(
                  '提示',
                  result?.Message ?? result?.message ?? '保存失败，请重试',
                  'warning'
              );
              return;
          }
  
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
          msg: result?.Message ?? result?.message ?? (mode === 'add' ? '新增成功' : '修改成功'),
          timeout: 2000
      });
  
      if (typeof onSaved === 'function') {
          onSaved(mode);
      }
  }


    saveBtn.on('click',save);

    function openAdd(){
        mode = 'add';
        currentRoleId = null;
        form.form('clear');
        dialog.dialog('setTitle','新增角色');
        titleBox.textbox('setValue','');
        disabledBox.combobox('setValue',0);
        describeBox.textbox('setValue','');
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