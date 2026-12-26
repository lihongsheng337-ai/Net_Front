interface JQuery<TElement = HTMLElement> {
  datagrid(options: {
    pagination?: boolean;
    columns?: { field: string; title: string; width?: number }[][];
    data?: { total: number; rows: object[] };
  }): this;
}