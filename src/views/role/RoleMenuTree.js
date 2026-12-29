import { getMuneTree } from "../../api/menu";


export async function initRoleMenuTree(page,canCheck) {
     const treeElement = page.find('#roleMenuTree');
     const status = page.find('#roleMenuStatus');
    
     status.text('正在加载菜单');
     // 如果上一次已经初始化过 zTree，先销毁，后面才能用最新菜单重新建树
     const oldTree = $.fn.zTree.getZTreeObj('roleMenuTree');
     if (oldTree) {
       oldTree.destroy();
     }
     try{
        const menus = (await getMuneTree()) || [];
        const tree = $.fn.zTree.init(treeElement, {
        check: {
        enable: true, //开启复选框
        chkboxType: { Y: 's', N: 's' }  //勾选父节点的时候,子节点一起勾选
      },
        callback: { beforeCheck: canCheck },
        data: {
        key: {
          name: 'MenuTitle'
        },
        simpleData: {
          enable: true,
          idKey: 'MenuId',
          pIdKey: 'MenuFatherId',
          rootPId: null
        }
      }
    }, menus);
        tree.expandAll(true);
        return tree;
     }catch(error){
        console.error('加载菜单失败', error);
        status.text('加载菜单失败，请刷新页面后重试');
        return null;
     }
}