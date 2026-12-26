export interface AdminListQuery {
  page?: number;
  pageSize?: number;
  from?: Date;
  to?: Date;
}

export interface AdminOrderQuery extends AdminListQuery {
  status?: string;
  buyerId?: string;
  farmerId?: string;
}

export interface AdminPaymentQuery extends AdminListQuery {
  status?: string;
  orderId?: string;
  userId?: string;
}

export interface AdminTransportQuery extends AdminListQuery {
  status?: string;
  orderId?: string;
  transporterId?: string;
}
