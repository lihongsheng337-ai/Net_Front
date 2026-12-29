import {getMuneTree} from '../../api/menu.js';

export async function initRoleMenuTree(page, canCheck) {
    const treeElement = page.find('#roleMenuTree');
    const status = page.find('#roleMenuStatus');

    status.text('正在加载菜单..');

    try{
        const menus = await getMuneTree();
        const  tree = $.fn.zTree.init(treeElement,{ //要把数据放到哪个html参数中
            check:{
                enable: true,
                chkboxType: { Y: 's', N: 's' }
            },
            callback: { beforeCheck: canCheck },
            data:{
                key:{
                    name: 'MenuTitle'
                },
                simpleData:{
                    enable: true,   //true代表菜单数据是扁平化列表
                    idKey: 'MenuId', //根据menuId来建立父子关系
                    pIdKey: 'MenuFatherId', //每个节点通过 MenuFatherId 指向父节点的 MenuId
                    rootPId: null  //MenuFatherId 为 null 的菜单是最顶层节点
                }
            }
        },menus); //menus是数据
        tree.expandAll(true);
        return tree;
    }catch (error){
        console.error('加载菜单失败',error);
        status.text('加载菜单失败,请刷新页面后重试');
        return null;
    }
}
