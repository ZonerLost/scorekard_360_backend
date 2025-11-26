import type { BrokerStatus } from "./broker.model";

export interface BrokerApplyInput {
  notes?: string;
}

export interface BrokerReferralsQuery {
  page?: number;
  limit?: number;
}

export interface AdminListBrokersQuery {
  page?: number;
  limit?: number;
  status?: BrokerStatus;
}

export interface AdminUpdateBrokerStatusInput {
  status: BrokerStatus;
}
