import { getMenuDetail,getMuneTree, saveMenu } from "../../api/menu.js";
import dialogHtml from './MenuDialog.html?raw';


const ROOT_MENU_ID = '00000000-0000-0000-0000-000000000000';
export function initMenuDialog(onSaved){
  //拿到html对象
  const dialog = $(dialogHtml).appendTo('body');
  const form = dialog.find('form');
  const titleBox = dialog.find('input[name="MenuTitle"]');
  const parentTitleBox = dialog.find('input[name="ParentTitle"]');
  const typeBox = dialog.find('select[name="MenuType"]');
  const urlBox = dialog.find('input[name="MenuUrl"]');
  const disabledBox = dialog.find('select[name="MenuDisabled"]');
  const describeBox = dialog.find('input[name="MenuDescribe"]');
  const saveBtn = dialog.find('#saveMenuBtn');

  //初始化
  $.parser.parse(dialog[0]);


  let mode = 'add';
  let currentMenuId = null;
  let currentFatherId = ROOT_MENU_ID;
  let saving = false;

  dialog.dialog({
    title: '菜单',
    width: 420,
    closed: true,
    modal: true,
    onBeforeClose: function(){return !saving;}
  })

  function normalizeId(id){
    return String(id ?? '').trim().toLowerCase();
  }

  function isRootMenu(id){
    const value = normalizeId(id);
    return value === '' || value === ROOT_MENU_ID;
  }

  function normalizeCode(value,fallback){
    const text = String(value ?? '').trim();
    return text === '0' || text === '1' ? text : fallback;
  }

  function getErrorMessage(error,fallback){
    const data = error?.responseJSON;
    return data?.message ?? data?.Message ?? fallback;
  }

  async function save(){
    if(saving){
      return;
    }
  

  //定义变量
  const title = titleBox.textbox('getValue').trim();
  const type = typeBox.combobox('getValue');
  const url = urlBox.textbox('getValue').trim();
  const disabled = disabledBox.combobox('getValue');
  const describe = describeBox.textbox('getValue');

  //前端判空
   if (title === '') {
      $.messager.alert('提示', '请输入菜单名称', 'warning');
      return;
    }
    if (type !== '0' && type !== '1') {
      $.messager.alert('提示', '请选择菜单类型', 'warning');
      return;
    }
    if (type === '1' && url === '') {
      $.messager.alert('提示', '菜单类型为「菜单」时，请输入功能路径', 'warning');
      return;
    }
    if (disabled !== '0' && disabled !== '1') {
      $.messager.alert('提示', '请选择菜单状态', 'warning');
      return;
    }

    saving = true;
    saveBtn.linkbutton('disable');
    let result = null;
    let saved = false;

    try{
      const menus = (await getMuneTree()) || [];
      const duplicated = menus.some(function (menu){
        //mode默认为add
        const isCurrent = mode === 'edit' &&normalizeId(menu.MenuId) === normalizeId(currentMenuId);
        if(isCurrent)
        {
          return false;
        }

        // 判断当前遍历到的这个菜单名称
        // 和我本次修改的菜单名称是否一致,
        return String(menu.MenuTitle ?? '').trim().toLowerCase() 
        === title.toLowerCase();
      });
      

      if(duplicated){
        $.messager.alert('提示', '菜单名称已存在请换一个名称', 'warning');
        return;
      }

      const request = {
        //新增时,为空,让后端生成menuid
        MenuId: mode === 'edit' ? currentMenuId : undefined,
        //修改时把fatherId传到后端
        MenuFatherId: mode === 'edit' ? currentFatherId : (currentFatherId ?? ROOT_MENU_ID),
        MenuTitle: title,
        MenuType: type,
        MenuUrl: url,
        MenuDisabled: disabled,
        MenuDescribe: describe,
        Sign: mode === 'edit' ? 0 : 1
      };
      
      //调用后端的保存方法
      result = await saveMenu(request);
      saved =true;
    }catch(error){
      console.error('保存菜单失败', error);
      $.messager.alert('提示', getErrorMessage(error, '保存失败，请重试'), 'error');
    }finally {
      saving = false;
      saveBtn.linkbutton('enable');
    }

    //如果没有保存成功就不走下面的弹窗逻辑
    if(!saved){
      return;
    }

    dialog.dialog('close');

    $.messager.show({
      title: '提示',
      msg: result?.message ?? (mode === 'add' ? '新增成功' : '修改成功'),
      timeout: 2000
    });
      if(typeof onSaved === 'function'){
        onSaved()
      }
  }

  saveBtn.on('click',save);

  function openAdd(parentMenu) {
      mode = 'add';
      currentMenuId = null;
      currentFatherId = parentMenu ? parentMenu.MenuId : ROOT_MENU_ID;
  
      form.form('clear');
      dialog.dialog('setTitle', '新增菜单');
      titleBox.textbox('setValue', '');
      parentTitleBox.textbox('setValue', parentMenu ? parentMenu.MenuTitle : '顶级菜单');
      typeBox.combobox('enable');
      typeBox.combobox('setValue', '1');
      urlBox.textbox('setValue', '');
      disabledBox.combobox('setValue', '0');
      describeBox.textbox('setValue', '');
      form.form('resetValidation');
      dialog.dialog('open');
    }
  
    async function openEdit(menuId) {
      const detail = await getMenuDetail(menuId);
  
      mode = 'edit';
      currentMenuId = detail.MenuId;
      currentFatherId = detail.MenuFatherId ?? ROOT_MENU_ID;
  
      form.form('clear');
      dialog.dialog('setTitle', '修改菜单');
      titleBox.textbox('setValue', detail.MenuTitle ?? '');
      parentTitleBox.textbox('setValue', detail.MenuFatherTitle || (isRootMenu(detail.MenuFatherId) ? '顶级菜单' : ''));
      typeBox.combobox('enable');
      typeBox.combobox('setValue', normalizeCode(detail.MenuType, '1'));
      typeBox.combobox('disable');
      urlBox.textbox('setValue', detail.MenuUrl ?? '');
      disabledBox.combobox('setValue', normalizeCode(detail.MenuDisabled, '0'));
      describeBox.textbox('setValue', detail.MenuDescribe ?? '');
      form.form('resetValidation');
      dialog.dialog('open');
    }
  
    return {
    openAdd: openAdd,
    openEdit: openEdit
  };


}