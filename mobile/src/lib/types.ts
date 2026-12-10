export type FpaStatus = 'pending' | 'approved' | 'rejected';
export type PoStatus = 'below' | 'above' | 'equal' | 'none';
export type OtpChannel = 'whatsapp' | 'sms';

export interface User {
  id: string;
  name: string;
  initials: string;
  job: string | null;
  email: string | null;
  phone: string | null;
}

export interface Person {
  userId: string;
  name: string;
  initials: string;
  job: string | null;
  action: 'APPROVE' | 'REJECT' | null;
  openedAt: string | null;
  actionAt: string | null;
  notes: string | null;
}

export interface FpaListItem {
  id: string;
  code: string;
  createdAt: string;
  status: FpaStatus;
  policeNo: string | null;
  assetName: string | null;
  itemCount: number;
  pcs: number;
  spareParts: number;
  feeCount: number;
  fees: number;
  grandTotal: number;
  people: Person[];
}

export interface FpaList {
  counts: { all: number; pending: number; approved: number; rejected: number };
  items: FpaListItem[];
}

export interface FpaItem {
  id: string;
  name: string;
  partNumber: string | null;
  quantity: number;
  uom: string | null;
  price: number;
  poPrice: number | null;
  total: number;
  poTotal: number | null;
  diffPerUnit: number | null;
  poStatus: PoStatus;
}

export interface FpaFee {
  id: string;
  description: string | null;
  amount: number;
}

export interface FpaDetail {
  id: string;
  code: string;
  status: FpaStatus;
  policeNo: string | null;
  assetName: string | null;
  poolName: string | null;
  inDate: string | null;
  itemCount: number;
  pcs: number;
  spareParts: number;
  feeCount: number;
  feesTotal: number;
  grandTotal: number;
  canAct: boolean;
  approver: (Person & { state: 'reviewing' | 'approved' | 'rejected' }) | null;
  poSummary: {
    maintenanceWithPo: number;
    poTotal: number;
    diff: number;
    below: number;
    above: number;
    equal: number;
    none: number;
  };
  items: FpaItem[];
  fees: FpaFee[];
}
