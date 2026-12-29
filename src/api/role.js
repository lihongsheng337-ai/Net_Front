export function getRolePage(page, pageSize) {
  return $.ajax({
    url: '/api/role/list',
    method: 'POST',
    contentType: 'application/json',
    dataType: 'json',
    data: JSON.stringify({ Page: page, PageSize: pageSize })
  });
}

export function getRoleDetail(roleId) {
  return $.ajax({
    url: '/api/role/detail',
    method: 'GET',
    dataType: 'json',
    data: { id: roleId }
  });
}

// 保存信息按钮
export function saveRole(request){
  return $.ajax({
    url: '/api/role/save',
    method: 'POST',
    contentType: 'application/json',
    dataType: 'json',
    data: JSON.stringify(request)
  });
}


export function getRoleBoundMenus(roleId) {
  return $.ajax({
    url: '/api/role/boundMenus',
    method: 'GET',
    dataType: 'json',
    data: { id: roleId }
  });
}

export function bindRoleMenus(roleId,menus){
  return $.ajax({
    url: '/api/role/bindMenu',
    method: 'POST',
    dataType: 'json',
    contentType: "application/json",
    data: JSON.stringify({
      RelationRoleId: roleId,
      RelationMenuIds: menus
    })
  })
}


export function deleteRole(roleId){
  return $.ajax({
    url: `/api/role/delete?id=${encodeURIComponent(roleId)}`,
    method: 'DELETE'
  });
}

export function deleteRoles(roleIds) {
  return $.ajax({
    url: '/api/role/batchDelete',
    method: 'POST',
    contentType: 'application/json',
    dataType: 'json',
    data: JSON.stringify({ RoleIds: roleIds })
  });
}
