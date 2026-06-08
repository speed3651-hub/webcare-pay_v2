export enum PayMethod {
  CARD = "CARD",
  BANK = "BANK",
  VBANK = "VBANK",
  EPAY = "EPAY"
}

export interface PaymentRequest {
  payMethod: PayMethod;
  mid: string;
  moid: string;
  goodsName: string;
  goodsCnt: number;
  amt: number;
  taxFreeAmt: number;
  buyerName: string;
  buyerTel: string;
  buyerEmail: string;
  returnUrl: string;
  currency: string;
  merchantKey: string;
  installment: string; // "00" = 일시불, etc.
}

export interface TransactionRecord {
  success: boolean;
  timestamp: string;
  data: {
    mid: string;
    tid: string;
    moid: string;
    aid: string;
    gid: string;
    payMethod: string;
    amt: number;
    taxFreeAmt: number;
    status: number; // 0 = success, 1 = failure
    authNum: string;
    approvedAt: string;
    receiptUrl: string;
    card?: {
      acquCardCode: string;
      acquCardName: string;
      cardQuota: string;
      cardNum: string;
      fnCd: string;
      fnName: string;
      currency: string;
    };
    buyer: {
      name: string;
      tel: string;
      email: string;
    };
    goods: {
      name: string;
      cnt: number;
    };
    errorMsg?: string;
  };
}

export interface EmbedSettings {
  buttonText: string;
  buttonColor: string;
  theme: "dark" | "light";
  showLogo: boolean;
}

export interface PaymentPlan {
  id: string;
  name: string;
  price: number;
  vat: number;
  features: string[];
  badge?: string;
  icon: string;
  buttonText: string;
}
