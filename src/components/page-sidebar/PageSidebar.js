import sidebarHtml from './PageSidebar.html?raw';
import './PageSidebar.css';

const pageNodes = [
  {
    id: 'root',
    name: '实训原型',
    open: true,
    children: [
      { id: 'menu', name: '菜单管理' },
      { id: 'role', name: '角色管理' }
    ]
  }
];

export function initPageSidebar(onPageChange) {
  $('#pageSidebar').html(sidebarHtml);
  const title = $('#currentPageTitle');

  function showPage(node) {
    title.text(node.name);
    onPageChange(node.id);
  }

  const tree = $.fn.zTree.init($('#pageNav'), {
    view: { selectedMulti: false },
    callback: {
      onClick: function (_event, _treeId, node) {
        showPage(node);
      }
    }
  }, pageNodes);

  const initialPage = tree.getNodeByParam('id', 'role');
  tree.selectNode(initialPage);
  showPage(initialPage);
}
