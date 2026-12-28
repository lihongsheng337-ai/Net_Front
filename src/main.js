const roleGrid = $('#roleGrid')
const editBtn = $('#editBtn')

roleGrid.datagrid({
    pagination:true,
    pageSize : 2,
    pageList : [2,10,20],
    // 关闭 EasyUI 自带的点击整行选中功能
    onBeforeSelect: function () {
        return false;
    },
    columns: [[
        {
      field: 'roleSelect',
      title: '',
      width: 44,
      align: 'center',
      formatter: function (value, row, index) {
        return `<input type="radio" name="roleChoice" data-index="${index}"
                       aria-label="选择第 ${index + 1} 行角色">`;
      }
        },
        {field: 'RoleTitle' , title: '角色名称', width: 160},
        {field:'RoleDisabled',title:"角色状态",width:240},
        {field: 'RoleDescribe',title:'角色描述',width: 240}
    ]],
    loader: function(param,success,error){
        $.ajax({
    url: 'api/role/list',
    method: 'POST',
    contentType: 'application/json',
    dataType: "json",
    data: JSON.stringify({
        Page: param.page,
        PageSize: param.rows
    }),
    success: function (result) {
        success({
            total: result.Total,
            rows: result.RoleItems
        });
    },
    error: onerror
    })
    }
});

editBtn.on('click',function(){
    const panel = roleGrid.datagrid('getPanel');
    const checkRadio = panel.find('input[name = "roleChoice:checked"')

    if(checkRadio.length === 0){
        alert('请选择一个角色');
        return;
    }

    const index = Number(checkRadio.attr('data-index'));
    const rows = roleGrid.datagrid('getRows');
    const roleId = rows[index].RoleId;
})

// 表格初始化结束后，只监听圆圈的点击
const panel = roleGrid.datagrid('getPanel');
panel.on('click', 'input[name="roleChoice"]', function () {
  const index = Number(this.dataset.index);
  const rows = roleGrid.datagrid('getRows');
  const role = rows[index];
  console.log('选中的角色 ID', role.RoleId);
});


const pageNodes = [
    {
        id: 'root',
        name: '实训原型',
        open: true,
        children: [
            {id: 'menu',name: '菜单管理'},
            {id: 'role',name: '角色管理'}
        ]
    }
];

function showPage(node){
    $('#currentPageTitle').text(node.name);

    $('#app').prop('hidden',node.id !== 'role');
    $('#menuPage').prop('hidden',node.id !== 'menu');

    if(node.id === 'role'){
        roleGrid.datagrid('resize');
    }
}

const pageTree = $.fn.zTree.init($('#pageNav'), {
  view: {
    selectedMulti: false
  },
  callback: {
    onClick: function (event, treeId, node) {
      showPage(node);
    }
  }
}, pageNodes);

pageTree.selectNode(pageTree.getNodeByParam('id','role'));




