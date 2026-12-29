import { saveRole } from "../../api/role";
import dialogHtml from './RoleAddDialog.html?raw';
import './RoleAddDialog.css';

export function initRoleAddDialog(onSaved){

    const dialog = $(dialogHtml).appendTo('body');
    const titleInput = dialog.find('#addRoleTitle');
    const description = dialog.find('#addRoleDescribe');
    const statusInputs = dialog.find('input[name="addRoleStatus"]');

    const saveBtn = dialog.find('#addRoleSaveBtn');

    dialog.dialog({
        title: '新增角色',
        width: 380,
        closed: true,
        modal: true,
        onBeforeClose: function(){
            return !saveBtn.prop('disabled');
        }
    })

    saveBtn.on('click',async function (){
        const title = titleInput.val().trim();
        const status = statusInputs.filter(':checked').val();

        if(title === ''){
            alert('请输入角色名称');
            return;
        }

        if(status === undefined){
            alert('请输入角色状态');
            return;
        }

        const request = {
            RoleTitle: title,
            RoleDescribe: description.val(),
            RoleDisabled: status,
            Sign: 1
        };

        saveBtn.prop('disabled',true);

        try{
            await saveRole(request);
        }catch(error){
            console.error('角色新增失败',error);
            alert('保存失败,请重试');
            return;
        }finally{
            saveBtn.prop('disabled',false)
        }


        dialog.dialog('close');
        onSaved();
    });
    return function openAddDialog() {
        titleInput.val('');
        description.val('');
        statusInputs.val(['0']);
        dialog.dialog('open');
  };
}