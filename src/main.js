import appHtml from './App.html?raw';
import { initPageSidebar } from './components/page-sidebar/PageSidebar.js';
import { initMenuPage } from './views/menu/MenuPage';
import menuPageHtml from './views/menu/MenuPage.html?raw';
import { initRolePage } from './views/role/RolePage.js';

$('#app').html(appHtml);

const rolePage = $('#rolePage');
const menuPage = $('#menuPage').html(menuPageHtml);
const resizeRoleGrid = initRolePage(rolePage);
let menuGrid;


initPageSidebar(function (pageId) {
  rolePage.prop('hidden', pageId !== 'role');
  menuPage.prop('hidden', pageId !== 'menu');

  if (pageId === 'role') {
    resizeRoleGrid();
  }

  if(pageId === 'menu')
  {
    if(menuGrid){
        menuGrid.treegrid('resize');
    }else{
        menuGrid = initMenuPage(menuPage)
    }
  }
});




