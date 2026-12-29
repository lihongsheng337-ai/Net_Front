export function getMuneTree(){
    return $.ajax({
        url: 'api/menus/tree',
        method: 'GET',
        dataType: 'json'
    });
}

export function getMenuPage(page, pageSize) {
  return $.ajax({
    url: '/api/menus/pageList',
    method: 'POST',
    contentType: 'application/json',
    dataType: 'json',
    data: JSON.stringify({ Page: page, PageSize: pageSize })
  });
}


export function getMenuDetail(menuId) {
  return $.ajax({
    url: '/api/menus/detail',
    method: 'GET',
    dataType: 'json',
    data: { menuId }
  });
}

export function saveMenu(request) {
  return $.ajax({
    url: '/api/menus/save',
    method: 'POST',
    contentType: 'application/json',
    dataType: 'json',
    data: JSON.stringify(request)
  });
}

export function deleteMenu(menuId) {
  return $.ajax({
    url: `/api/menus/delete?id=${encodeURIComponent(menuId)}`,
    method: 'DELETE'
  });
}