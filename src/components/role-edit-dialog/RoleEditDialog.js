import { getRoleDetail, saveRole } from '../../api/role.js';
import dialogHtml from './RoleEditDialog.html?raw';
import './RoleEditDialog.css';

export function initRoleEditDialog(onSaved) {
  const dialog = $(dialogHtml).appendTo('body');
  const saveBtn = dialog.find('#saveRoleBtn');
  let currentRoleId = null;

  dialog.dialog({
    title: '修改角色',
    width: 380,
    closed: true,
    modal: true,
    onBeforeClose: function() {
      return !saveBtn.prop('disabled');
    }
  });

  saveBtn.on('click', async function () {
    const title = dialog.find('#editRoleTitle').val().trim();
    const status = dialog.find('input[name= "roleStatus"]:checked').val();
    const description = dialog.find('#roleDescribe').val();

    if(title === '' && status === undefined && description === ''){
      alert('请填写参数');
      return;
    }

    
    const request = {
  RoleId: currentRoleId,
  RoleTitle: title,
  RoleDisabled: status,
  RoleDescribe: description,
  Sign: 0
};

    saveBtn.prop('disabled',true);

    try{
      await saveRole(request)
    }catch(error){
      console.error('保存角色失败',error);
      alert('保存失败,请重试');
      return;
    }finally{
      saveBtn.prop('disabled',false)
    }

    dialog.dialog('close');
    onSaved();
  });


  return async function openEditDialog(roleId) {
    const detail = await getRoleDetail(roleId);

    currentRoleId = roleId;

    dialog.find('#editRoleTitle').val(detail.RoleTitle);
    dialog.find('#roleDescribe').val(detail.RoleDescribe);
    dialog.find('input[name="roleStatus"]').val([String(detail.RoleDisabled).trim()]);
    dialog.dialog('open');
  };
}
