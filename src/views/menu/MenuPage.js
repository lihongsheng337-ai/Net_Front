import menuPageHtml from './MenuPage.html?raw'
import './MenuPage.css'
import { initMenuDialog } from '../../components/menu-dialog/MenuDialog.js';
import { getMenuPage, getMuneTree,deleteMenu } from '../../api/menu';

export function initMenuPage(page){
  page.html(menuPageHtml);
  $.parser.parse(page[0]);

  //定义变量
  const menuGrid = page.find('#menuGrid');
  const addBtn = page.find('#addMenuBtn');
  const editBtn = page.find('#editMenuBtn');
  const deleteBtn = page.find('#deleteMenuBtn');
  const searchBtn = page.find('#searchMenuBtn');
  //初始化菜单
  const menuDialog = initMenuDialog(function () {
      menuGrid.treegrid('reload');
  });

  //配置树形表格
  menuGrid.treegrid({
    loader: function(params,success,error){

      //调用后端分页列表代码
      getMenuPage(params.page || 1 ,params.rows || 10).done(function (result) {
          success({
            total: result?.Total ?? 0,
            rows: result?.Rows ?? []
          });
      }).fail(error);
    },
    //成功时的逻辑
    onLoadSuccess: function(){
      menuGrid.treegrid('expandAll');
    },
    //失败时的逻辑
    onLoadError: function(){
      console.error('加载菜单列表失败', arguments[0]);
      $.messager.alert('提示', '加载菜单列表失败，请稍后重试', 'error');
    }
  });
    //重新加载返回第一页
    menuGrid.treegrid('load'); 


    //点击新增按钮的时候
    addBtn.on('click',function(){
      //获取分页列表选择的菜单记录
      const parentMenu = menuGrid.treegrid('getSelected');
      menuDialog.openAdd(parentMenu);
    });


    //点击修改按钮的时候,需要等待后端响应信息->async+await
    editBtn.on('click',async function(){
      //获取记录
      const menu = menuGrid.treegrid('getSelected');
      if(!menu){
        //替换成打印后端的响应
        $.messager.alert('提示', '请选择需要修改的菜单', 'warning');
        return;
      }

      //禁用保存按钮防止重复提交
      editBtn.linkbutton('disable');

      try{
        //调用后端接口
        await menuDialog.openEdit(menu.MenuId)

      }catch(error){
        console.error('获取菜单详情失败', error);
        console.error('HTTP 状态：', error?.status, error?.statusText);
        console.error('后端响应：', error?.responseJSON ?? error?.responseText);
        const message = getErrorMessage(error, '获取菜单详情失败，请重试');
        $.messager.alert('获取菜单详情失败', $('<div>').text(message).html(),'error');        
      }finally{
        editBtn.linkbutton('enable');
      }
    });


    //点击删除按钮的时候
    deleteBtn.on('click',async function (){
      //先对数据进行校验
      const selected = menuGrid.treegrid('getSelected');
      if(!selected){
        $.messager.alert('提示','请选择需要删除的菜单','warning');
        return;
      }
      //判断当前节点是否有子节点
      deleteBtn.linkbutton('disable');
      try{
        const menus = (await getMuneTree()) || [];
        //选择删除节点的id
        const selectedId = selected.MenuId;
        const hasChild = menus.some(function (menu){
          return menu.MenuFatherId === selectedId;
        });
        
        if(hasChild){
          $.messager.alert('提示','当前节点有子节点,请先删除后重试','warning');
          return;
        }
        
      }catch(error){
          console.error('查询子菜单失败', error);
          $.messager.alert('提示', getErrorMessage(error, '查询子菜单失败，请重试'), 'error');
          return;
      }finally{
        deleteBtn.linkbutton('enable');
      }
      

      //执行删除逻辑
      $.messager.confirm('确认删除','确认删除该菜单吗?',async function (confirm) {
        if(!confirm)
        return;
        deleteBtn.linkbutton('disable');
      try{
        const result = await deleteMenu(selected.MenuId);

        if (result?.Success !== true) {
          $.messager.alert(
            '提示',
            result?.Message ?? result?.message ?? '删除失败，请重试',
            'warning'
          );
          return;
        }

        $.messager.show({
          title: '提示',
          msg: result?.Message ?? result?.message ?? '删除成功',
          timeout: 2000
        });
        //刷新列表并且停留在当前页
        menuGrid.treegrid('reload');
      }catch(error){
        console.error('删除菜单失败', error);
        console.error('HTTP 状态：', error?.status, error?.statusText);
        console.error('后端响应：', error?.responseJSON ?? error?.responseText);

        const message = getErrorMessage(error, '删除失败，请重试');
        $.messager.alert(
          '删除菜单失败',
          $('<div>').text(message).html(),
          'error'
          );
      }finally{
        deleteBtn.linkbutton('enable');
      }
      });
    });

    searchBtn.on('click',function() {
        menuGrid.treegrid('load');
    });
    return menuGrid;
}



//封装错误信息返回方法
function getErrorMessage(error, fallback) {
  const data = error?.responseJSON;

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
