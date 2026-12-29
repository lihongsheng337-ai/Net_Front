import appHtml from './App.html?raw';
import { initPageSidebar } from './components/page-sidebar/PageSidebar.js';
import { initMenuPage } from './views/menu/MenuPage';
import { initRolePage } from './views/role/RolePage.js';

$('#app').html(appHtml);

const rolePage = $('#rolePage');
const menuPage = $('#menuPage');
let rolePageApi;
let menuGrid;

initPageSidebar(function (pageId) {
  rolePage.prop('hidden', pageId !== 'role');
  menuPage.prop('hidden', pageId !== 'menu');

  if (pageId === 'role') {
    if (rolePageApi) {
      rolePageApi.resize();
      rolePageApi.refresh();
    } else {
      rolePageApi = initRolePage(rolePage);
    }
  }

  if (pageId === 'menu') {
    if (menuGrid) {
      menuGrid.treegrid('resize');
      menuGrid.treegrid('load');
    } else {
      menuGrid = initMenuPage(menuPage);
    }
  }
});