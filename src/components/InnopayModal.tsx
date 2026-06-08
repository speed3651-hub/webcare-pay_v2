import React, { useState, useEffect } from "react";
import { PaymentRequest, TransactionRecord, PayMethod } from "../types";
import { X, Check, ShieldCheck, AlertCircle, Receipt, HelpCircle, CreditCard, Wallet, Layers, HelpCircle as HelpIcon } from "lucide-react";

interface InnopayModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentRequest: PaymentRequest;
  onPaymentComplete: (record: TransactionRecord) => void;
}

type ModalStep = "CONFIRM" | "METHOD_CHOICE" | "CARD_DETAILS" | "BANK_TRANSFER" | "VIRTUAL_ACCOUNT" | "EASY_PAY" | "CONFIRM_FINAL" | "PROCESSING" | "RESULT";

export default function InnopayModal({
  isOpen,
  onClose,
  paymentRequest,
  onPaymentComplete,
}: InnopayModalProps) {
  const [step, setStep] = useState<ModalStep>("CONFIRM");
  const [selectedCard, setSelectedCard] = useState("현대카드");
  const [installment, setInstallment] = useState("00");
  const [cardNumber, setCardNumber] = useState("1234-5678-9012-3456");
  const [selectedBank, setSelectedBank] = useState("신한은행");
  const [selectedEasyPay, setSelectedEasyPay] = useState("카카오페이");
  const [merchantKey, setMerchantKey] = useState("");
  const [processingProgress, setProcessingProgress] = useState(0);
  const [result, setResult] = useState<TransactionRecord | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [integrationMode, setIntegrationMode] = useState<"SIMULATOR" | "REAL_SDK">("SIMULATOR");
  const [sdkWarning, setSdkWarning] = useState<string | null>(null);

  // Initialize merchant key from request
  useEffect(() => {
    if (isOpen) {
      setStep("CONFIRM");
      setMerchantKey(paymentRequest.merchantKey || "Ma29gyAFhvv/+e4/AHpV6pISQIvSKziLIbrNoXPbRS5nfTx2DOs8OJve+NzwyoaQ8p9Uy1AN4S1I0Um5v7oNUg==");
      setProcessingProgress(0);
      setResult(null);
      setShowReceipt(false);
    }
  }, [isOpen, paymentRequest]);

  if (!isOpen) return null;

  // Generate random IDs
  const generateTid = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    return `${paymentRequest.mid}0108${dateStr.slice(2)}${Math.floor(100000 + Math.random() * 900000)}`;
  };

  const generateAuthNum = () => {
    return String(Math.floor(10000000 + Math.random() * 90000000));
  };

  const handleStartPayment = () => {
    if (integrationMode === "REAL_SDK") {
      // Find active payment function
      const payFunc = (window as any).innopay_pay || (window as any).goPay || (window as any).gopay;
      if (!payFunc) {
        setSdkWarning(
          "이노페이(INNOPAY) 결제 모듈 스크립트가 온전히 호출되지 않았습니다. 현재 AI Studio 미리보기 브라우저 iFrame의 샌드박스 정책으로 외부 스크립트 차단이 원인일 수 있습니다. 상단 바 '새 탭에서 열기'를 클릭해 안전한 브라우저 창에서 호출해주시거나, '가상 시뮬레이터' 모드를 사용해 주세요."
        );
        return;
      }

      setSdkWarning(null);

      // Extract form
      const form = document.getElementById("innopayPayForm") as HTMLFormElement;
      if (form) {
        try {
          // Launch real pg module
          payFunc(form);
        } catch (err: any) {
          console.error("Failed to execute Innopay call: ", err);
          setSdkWarning(`이노페이 호출 도중 오류가 발생했습니다: ${err.message || err}. 새 탭 열기 환경에서 실행하시는 것을 적극 추천드립니다.`);
        }
      } else {
        setSdkWarning("인증 연동 폼(innopayPayForm) 요소를 DOM에서 생성할 수 없습니다.");
      }
    } else {
      // Route to appropriate step based on chosen payMethod
      if (paymentRequest.payMethod === PayMethod.CARD) {
        setStep("CARD_DETAILS");
      } else if (paymentRequest.payMethod === PayMethod.BANK) {
        setStep("BANK_TRANSFER");
      } else if (paymentRequest.payMethod === PayMethod.VBANK) {
        setStep("VIRTUAL_ACCOUNT");
      } else if (paymentRequest.payMethod === PayMethod.EPAY) {
        setStep("EASY_PAY");
      } else {
        setStep("CONFIRM_FINAL");
      }
    }
  };

  const submitPayment = (isSuccessful: boolean = true) => {
    setStep("PROCESSING");
    setProcessingProgress(15);

    // Simulate PG Network latency
    const interval = setInterval(() => {
      setProcessingProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 100;
        }
        return prev + Math.floor(Math.random() * 25) + 5;
      });
    }, 300);

    setTimeout(() => {
      clearInterval(interval);
      const now = new Date();
      const dateStr = now.toISOString().replace("T", " ").substring(0, 19);
      const tid = generateTid();
      const authNum = generateAuthNum();

      let payMethodLabel = "신용카드";
      let cardDetail = undefined;

      if (paymentRequest.payMethod === PayMethod.CARD) {
        payMethodLabel = `신용카드(${selectedCard})`;
        cardDetail = {
          acquCardCode: "01",
          acquCardName: selectedCard,
          cardQuota: installment,
          cardNum: cardNumber.replace(/-[0-9]{4}-/, "-****-"),
          fnCd: "01",
          fnName: selectedCard,
          currency: "KRW",
        };
      } else if (paymentRequest.payMethod === PayMethod.BANK) {
        payMethodLabel = `계좌이체(${selectedBank})`;
      } else if (paymentRequest.payMethod === PayMethod.VBANK) {
        payMethodLabel = `가상계좌(${selectedBank})`;
      } else if (paymentRequest.payMethod === PayMethod.EPAY) {
        payMethodLabel = `간편결제(${selectedEasyPay})`;
      }

      const txRecord: TransactionRecord = {
        success: isSuccessful,
        timestamp: dateStr,
        data: {
          mid: paymentRequest.mid,
          tid: tid,
          moid: paymentRequest.moid || `ORD-${Date.now()}`,
          aid: "testpay01a",
          gid: "GID000001g",
          payMethod: paymentRequest.payMethod,
          amt: paymentRequest.amt,
          taxFreeAmt: paymentRequest.taxFreeAmt,
          status: isSuccessful ? 0 : 1,
          authNum: isSuccessful ? authNum : "",
          approvedAt: dateStr,
          receiptUrl: `https://pg.innopay.co.kr/pay/issue/CardIssue.jsp?TID=${tid}`,
          buyer: {
            name: paymentRequest.buyerName || "미입력",
            tel: paymentRequest.buyerTel || "미입력",
            email: paymentRequest.buyerEmail || "test@testmail.com",
          },
          goods: {
            name: paymentRequest.goodsName || "테스트 상품",
            cnt: paymentRequest.goodsCnt || 1,
          },
          card: cardDetail,
          errorMsg: isSuccessful ? undefined : "카드사 한도 초과 또는 잔액이 부족합니다. (상용거래 승인거절 [51])",
        },
      };

      setResult(txRecord);
      setStep("RESULT");
      onPaymentComplete(txRecord);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in" id="innopay-modal-container">
      {/* Pop-up window casing */}
      <div className="relative w-full max-w-[450px] bg-[#1a1c24] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden text-gray-200">
        
        {/* Header bar mimicking Innopay layout */}
        <div className="bg-[#12141c] px-4 py-3 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center gap-2">
            <img 
              src="https://pg.innopay.co.kr/ipay/images/innopay_logo.png" 
              alt="INNOPAY" 
              className="h-5 brightness-110 object-contain"
            />
            <span className="text-xs bg-blue-900/40 text-blue-400 px-2 py-0.5 rounded font-semibold border border-blue-800/50">
              안전결제 대행
            </span>
          </div>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-white transition-colors duration-150 rounded-lg p-1 hover:bg-gray-800/50"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Step Content */}
        <div className="p-5 font-sans min-h-[360px] flex flex-col justify-between">
          
          {/* STEP 1: CONFIRM AMOUNT & LICENSE */}
          {step === "CONFIRM" && (
            <div className="flex-1 flex flex-col justify-between animate-fade-in" id="step-confirm-amount">
              <div>
                <div className="text-center py-4">
                  <div className="inline-block bg-blue-950/40 border border-blue-905 p-3 rounded-full mb-3 text-blue-400">
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <h3 className="text-lg font-bold text-white">결제 조건 확인</h3>
                  <p className="text-sm text-gray-400 mt-1 mb-4">
                    결제 연동 방식을 결정하고 상점 설정을 검토하세요.
                  </p>

                  {/* Mode Selector */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#12141c]/90 border border-gray-800 rounded-xl mb-4 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setIntegrationMode("SIMULATOR");
                        setSdkWarning(null);
                      }}
                      className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        integrationMode === "SIMULATOR"
                          ? "bg-blue-600 text-white shadow-md"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      💻 가상 시뮬레이터
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIntegrationMode("REAL_SDK");
                        const payFunc = (window as any).innopay_pay || (window as any).goPay || (window as any).gopay;
                        if (!payFunc) {
                          setSdkWarning("주의: 이노페이(INNOPAY) 결제 스크립트 라이브러리가 로드되지 않은 상태입니다. 실제 PG 통신을 위해서는 상단 '새 탭에서 열기' 등을 통해 샌드박스 제한이 없는 브라우저 환경에서 실행해 주세요.");
                        } else {
                          setSdkWarning(null);
                        }
                      }}
                      className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        integrationMode === "REAL_SDK"
                          ? "bg-emerald-600 text-white shadow-md"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      ⚡ 실제 PG 호출 (SDK)
                    </button>
                  </div>
                </div>

                {/* Sdk Warning */}
                {sdkWarning && (
                  <div className="bg-amber-950/20 border border-amber-900/40 p-3 rounded-xl text-xs text-amber-400 leading-normal mb-4">
                    <div className="font-bold flex items-center gap-1 mb-1">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                      환경 설정 & SDK 연동 안내
                    </div>
                    <p>{sdkWarning}</p>
                  </div>
                )}

                <div className="bg-gray-900/60 rounded-xl p-4 border border-gray-800/80 mb-4">
                  <div className="flex justify-between items-center pb-2.5 border-b border-gray-800">
                    <span className="text-xs text-gray-400 font-medium">상품명</span>
                    <span className="text-sm text-white font-bold">{paymentRequest.goodsName}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2.5">
                    <span className="text-xs text-gray-400 font-medium">결제요청 금액</span>
                    <span className="text-xl font-bold font-mono text-emerald-400">
                      {(paymentRequest.amt + paymentRequest.taxFreeAmt).toLocaleString()} <span className="text-xs text-gray-400 font-normal">원</span>
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">MID (가맹점 번호)</label>
                    <input 
                      type="text" 
                      disabled
                      value={paymentRequest.mid} 
                      className="w-full bg-[#12141c] border border-gray-800 rounded-lg px-3 py-2 text-xs text-gray-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">가맹점 서명 Key (Merchant-Key)</label>
                    <input 
                      type="text" 
                      value={merchantKey}
                      onChange={(e) => setMerchantKey(e.target.value)}
                      placeholder="Merchant-Key를 입력하세요"
                      className="w-full bg-gray-950/80 border border-gray-800 focus:border-blue-500 rounded-lg px-3 py-2 text-[11px] text-gray-300 font-mono outline-none"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">
                      ※ 샌드박스 라이선스 테스트 키가 기본 탑재되어 제공됩니다.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <button 
                  onClick={handleStartPayment}
                  className="w-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl transition duration-150 text-sm shadow-lg shadow-blue-900/20"
                >
                  다음 단계 진행하기
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: CREDIT CARD INPUTS */}
          {step === "CARD_DETAILS" && (
            <div className="flex-1 flex flex-col justify-between animate-fade-in" id="step-card-details">
              <div>
                <p className="text-xs text-gray-400 mb-3 text-center">신용카드인포메이션 — 안전한 다이렉트 결제</p>
                
                <div className="bg-[#12141c] rounded-xl p-4 border border-gray-800 mb-4">
                  <div className="flex justify-between text-xs text-gray-400 mb-2">
                    <span>가맹점</span>
                    <span className="text-gray-200">WebCare Pro</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>결제금액</span>
                    <span className="text-white font-bold">{(paymentRequest.amt + paymentRequest.taxFreeAmt).toLocaleString()}원</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">결제 발급사</label>
                    <select
                      value={selectedCard}
                      onChange={(e) => setSelectedCard(e.target.value)}
                      className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none focus:border-blue-500"
                    >
                      <option value="현대카드">현대카드 (MD)</option>
                      <option value="국민KB카드">KB국민카드</option>
                      <option value="신한카드">신한카드</option>
                      <option value="비씨카드">비씨카드 (BC)</option>
                      <option value="삼성카드">삼성카드</option>
                      <option value="롯데카드">롯데카드</option>
                      <option value="NH농협카드">NH농협카드</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">카드번호</label>
                    <input 
                      type="text" 
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="1234-5678-9012-3456"
                      className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none focus:border-blue-500 font-mono tracking-wider text-center"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 mb-1.5">할부개월</label>
                      <select
                        value={installment}
                        onChange={(e) => setInstallment(e.target.value)}
                        className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none focus:border-blue-500"
                      >
                        <option value="00">일시불</option>
                        {paymentRequest.amt >= 50000 && (
                          <>
                            <option value="02">2개월 (무이자)</option>
                            <option value="03">3개월 (무이자)</option>
                            <option value="06">6개월</option>
                            <option value="12">12개월</option>
                          </>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 mb-1.5">CVC 번호</label>
                      <input 
                        type="password" 
                        maxLength={3}
                        defaultValue="999"
                        className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none focus:border-blue-500 text-center font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex gap-2">
                <button 
                  onClick={() => submitPayment(false)}
                  className="flex-1 bg-red-950/40 hover:bg-red-900/60 text-red-400 text-xs py-3 px-2 rounded-xl border border-red-900/40 transition font-medium"
                >
                  오류 테스트 (실패)
                </button>
                <button 
                  onClick={() => submitPayment(true)}
                  className="flex-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold py-3 px-4 rounded-xl transition"
                >
                  안전 결제 승인
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: BANK TRANSFER */}
          {step === "BANK_TRANSFER" && (
            <div className="flex-1 flex flex-col justify-between animate-fade-in" id="step-bank-transfer">
              <div>
                <p className="text-xs text-gray-400 mb-3 text-center">실시간 계좌이체 시스템</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">출금 은행 선택</label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
                    >
                      <option value="신한은행">신한은행</option>
                      <option value="국민은행">KB국민은행</option>
                      <option value="우리은행">우리은행</option>
                      <option value="하나은행">하나은행</option>
                      <option value="토스뱅크">토스뱅크</option>
                      <option value="카카오뱅크">카카오뱅크</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">예금주명</label>
                    <input 
                      type="text" 
                      defaultValue={paymentRequest.buyerName}
                      className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">주민 등록 번호 / 사업자 구분</label>
                    <input 
                      type="text" 
                      placeholder="앞 6자리 + 뒤 1자리 (예: 991215-1)"
                      defaultValue="980101-1"
                      className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none text-center font-mono"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-6 flex gap-2">
                <button 
                  onClick={() => submitPayment(true)}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-xl transition text-sm"
                >
                  계좌 이체 승인하기
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: VIRTUAL ACCOUNT */}
          {step === "VIRTUAL_ACCOUNT" && (
            <div className="flex-1 flex flex-col justify-between animate-fade-in" id="step-virtual-account">
              <div>
                <p className="text-xs text-gray-400 mb-3 text-center">가상계좌 입금 기한 설정</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">가상 입금은행</label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full bg-gray-950/80 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
                    >
                      <option value="신한은행">신한은행 [가상]</option>
                      <option value="기업은행">IBK기업은행 [가상]</option>
                      <option value="우리은행">우리은행 [가상]</option>
                      <option value="국민은행">국민은행 [가상]</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">입금 기한</label>
                    <input 
                      type="text" 
                      disabled
                      value="2026년 06월 14일 23시 59분까지"
                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2.5 text-xs text-gray-400"
                    />
                  </div>
                  <p className="text-[11px] text-gray-500">
                    ※ 가상계좌 발급 시 지정된 고유 계좌로 입금하는 즉시 결제 승인 처리가 통보됩니다.
                  </p>
                </div>
              </div>
              <div className="mt-6">
                <button 
                  onClick={() => submitPayment(true)}
                  className="w-full bg-yellow-600 hover:bg-yellow-500 text-white font-bold py-3 px-4 rounded-xl transition text-sm"
                >
                  가상계좌 발급 받아 완료하기
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: EASY PAY */}
          {step === "EASY_PAY" && (
            <div className="flex-1 flex flex-col justify-between animate-fade-in" id="step-easy-pay">
              <div>
                <p className="text-xs text-gray-400 mb-3 text-center">동바리 / 스마트 간편결제 서비스</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: "카카오페이", color: "bg-yellow-400 hover:bg-yellow-300 text-gray-900 border-yellow-400", label: "KakaoPay" },
                    { id: "네이버페이", color: "bg-emerald-500 hover:bg-emerald-400 text-white border-emerald-500", label: "NaverPay" },
                    { id: "토스페이", color: "bg-blue-600 hover:bg-blue-500 text-white border-blue-600", label: "TossPay" },
                    { id: "애플페이", color: "bg-gray-100 hover:bg-white text-gray-950 border-gray-200", label: "ApplePay" }
                  ].map((x) => (
                    <button
                      key={x.id}
                      onClick={() => setSelectedEasyPay(x.id)}
                      className={`py-3.5 px-2 rounded-xl text-xs font-bold border flex flex-col items-center justify-center gap-1.5 transition ${
                        selectedEasyPay === x.id 
                          ? "ring-2 ring-blue-500 scale-[1.03] shadow-md shadow-black/20" 
                          : "opacity-75"
                      } ${x.color}`}
                    >
                      <span>{x.label}</span>
                    </button>
                  ))}
                </div>
                <div className="bg-[#12141c] p-3 rounded-lg border border-gray-800 mt-4 text-center">
                  <p className="text-xs text-gray-400 font-medium">선택된 간편결제 수단</p>
                  <p className="text-sm text-white font-bold mt-1">{selectedEasyPay} 간편 수단</p>
                </div>
              </div>
              <div className="mt-6">
                <button 
                  onClick={() => submitPayment(true)}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-xl transition text-sm"
                >
                  {selectedEasyPay} 앱 결제 호출
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: PROCESSING LOADER */}
          {step === "PROCESSING" && (
            <div className="flex-1 flex flex-col items-center justify-center py-8 animate-fade-in" id="step-processing">
              <div className="relative w-20 h-20 flex items-center justify-center">
                {/* Simulated Innopay Loading GIF Layout */}
                <img 
                  src="https://pg.innopay.co.kr/tpay/images/loading.gif" 
                  alt="Loading" 
                  className="w-16 h-16 opacity-90"
                  onError={(e) => {
                    // Fallback to beautiful CSS loader if hosted gif is blocked or missing
                    (e.target as HTMLElement).style.display = 'none';
                    const spinner = document.createElement('div');
                    spinner.className = 'w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin';
                    (e.target as HTMLElement).parentElement?.appendChild(spinner);
                  }}
                />
              </div>

              <div className="text-center mt-5">
                <h4 className="text-sm font-bold text-white">결제 대행 승인 처리 중</h4>
                <p className="text-xs text-gray-400 mt-1">
                  이노페이(INNOPAY) 금융 전산망과 안전하게 통신 중입니다.<br />
                  브라우저 창을 닫거나 새로고침하지 마십시오.
                </p>
              </div>

              {/* Secure Progress bar */}
              <div className="w-full bg-gray-900 border border-gray-800 h-2.5 rounded-full overflow-hidden mt-6">
                <div 
                  className="bg-gradient-to-r from-blue-600 to-indigo-500 h-full transition-all duration-150 ease-out"
                  style={{ width: `${processingProgress}%` }}
                ></div>
              </div>
              <span className="text-[10px] font-mono text-gray-500 mt-1">{processingProgress}% 안전 전송 완료</span>
            </div>
          )}

          {/* STEP 7: RESULT OF PAYMENT (Success or Fail precisely matching html structure) */}
          {step === "RESULT" && result && (
            <div className="flex-1 flex flex-col justify-between animate-fade-in" id="step-result">
              <div className="overflow-y-auto max-h-[360px] pr-1">
                {result.success ? (
                  /* SUCCESS LAYOUT (Ref: success checkout layout) */
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center bg-emerald-950/50 text-emerald-400 w-14 h-14 rounded-full border border-emerald-900 mb-2">
                      <Check className="w-8 h-8" strokeWidth={3} />
                    </div>
                    <h3 className="text-lg font-black text-emerald-400 tracking-tight">결제 완료 (성공)</h3>
                    <p className="text-xs text-gray-400 mt-1">상점 승인 요청 결과가 성공적으로 전송 완료 되었습니다.</p>

                    <ul className="text-xs space-y-2 mt-4 text-left border-t border-b border-gray-800/80 py-3">
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium">상품명</span>
                        <span className="text-gray-200 font-bold">{result.data.goods.name}</span>
                      </li>
                      <li className="flex justify-between items-center bg-gray-900/40 p-1.5 rounded">
                        <span className="text-gray-500 font-medium">최종 결제 금액</span>
                        <span className="text-sm font-bold font-mono text-emerald-400">
                          {(result.data.amt + result.data.taxFreeAmt).toLocaleString()}원
                        </span>
                      </li>
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium">구매자명</span>
                        <span className="text-white">{result.data.buyer.name}</span>
                      </li>
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium">결제 수단</span>
                        <span className="text-white font-mono">{result.data.payMethod}</span>
                      </li>
                      {result.data.card && (
                        <>
                          <li className="flex justify-between">
                            <span className="text-gray-500 font-medium">결제 카드</span>
                            <span className="text-blue-400">{result.data.card.fnName}</span>
                          </li>
                          <li className="flex justify-between">
                            <span className="text-gray-500 font-medium">할부 구분</span>
                            <span className="text-white font-mono">{result.data.card.cardQuota === "00" ? "일시불" : `${parseInt(result.data.card.cardQuota)}개월 할부`}</span>
                          </li>
                        </>
                      )}
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium">승인 일시</span>
                        <span className="text-white font-mono">{result.data.approvedAt}</span>
                      </li>
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium font-mono">승인번호</span>
                        <span className="text-emerald-300 font-bold font-mono">{result.data.authNum}</span>
                      </li>
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium">주문번호 (MOID)</span>
                        <span className="text-gray-400 font-mono text-[9px] select-all">{result.data.moid}</span>
                      </li>
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium">이노페이 거래번호 (TID)</span>
                        <span className="text-gray-400 font-mono text-[9px] select-all bg-gray-950 px-1 py-0.5 rounded border border-gray-850">{result.data.tid}</span>
                      </li>
                    </ul>
                  </div>
                ) : (
                  /* FAILURE LAYOUT (Ref: fail checkout layout) */
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center bg-red-950/50 text-red-400 w-14 h-14 rounded-full border border-red-900 mb-2">
                      <AlertCircle className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-bold text-red-400">결제 실패</h3>
                    <p className="text-xs text-gray-400 mt-1">가맹점 승인요청 중 거절 사유가 발생했습니다.</p>

                    <div className="bg-red-950/20 border border-red-900/35 p-3 rounded-xl text-left my-4">
                      <span className="text-[10px] uppercase font-bold text-red-400 tracking-wider">오류 상세 사유 (Error Detail)</span>
                      <p className="text-xs text-gray-300 mt-1 font-medium leading-relaxed">{result.data.errorMsg}</p>
                    </div>

                    <ul className="text-xs space-y-2 text-left border-t border-gray-800/80 pt-3">
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium">상품명</span>
                        <span className="text-gray-300">{result.data.goods.name}</span>
                      </li>
                      <li className="flex justify-between">
                        <span className="text-gray-500 font-medium font-mono">가맹점 ID (MID)</span>
                        <span className="text-gray-300 font-mono text-[10px]">{result.data.mid}</span>
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              {/* ACTIONS */}
              <div className="border-t border-gray-800/80 pt-4 mt-4 flex gap-2">
                <button 
                  onClick={onClose}
                  className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-200 font-bold py-2.5 px-4 rounded-xl transition text-xs"
                >
                  결제창 닫기
                </button>
                {result.success && (
                  <button 
                    onClick={() => setShowReceipt(true)}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded-xl transition text-xs flex items-center justify-center gap-1.5"
                  >
                    <Receipt className="w-4 h-4" />
                    매출 전표 영수증
                  </button>
                )}
                {!result.success && (
                  <button 
                    onClick={() => setStep("CARD_DETAILS")}
                    className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 px-4 rounded-xl transition text-xs"
                  >
                    다시 시도하기
                  </button>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Simulated Popup IFrame Window for card receipt (영수증) */}
      {showReceipt && result && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fade-in" id="receipt-overlay">
          <div className="w-full max-w-[380px] bg-white text-gray-900 rounded-2xl shadow-2xl border border-gray-100 overflow-hidden text-xs">
            <div className="bg-gray-100 px-4 py-3 flex justify-between items-center border-b border-gray-200">
              <span className="font-bold text-gray-700 flex items-center gap-1">
                <Receipt className="w-4.5 h-4.5 text-blue-600" />
                이노페이 신용카드 매출전표
              </span>
              <button 
                onClick={() => setShowReceipt(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-5 space-y-4 max-h-[480px] overflow-y-auto">
              <div className="text-center font-bold pb-2 border-b border-dashed border-gray-200">
                <h5 className="text-lg text-blue-600">INNOPAY 영수증</h5>
                <p className="text-[10px] text-gray-400 font-mono mt-0.5">{result.data.tid}</p>
              </div>

              <div className="space-y-1.5">
                <h6 className="font-bold text-gray-800 text-[11px] mb-2 uppercase border-b pb-1">1. 신용카드 승인 내역</h6>
                <div className="flex justify-between">
                  <span className="text-gray-500">가맹점명</span>
                  <span className="font-bold text-gray-800">WebCare Pro</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">사업자번호</span>
                  <span className="text-gray-800">120-80-00000</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">카드종류</span>
                  <span className="text-gray-800">{selectedCard}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">카드번호</span>
                  <span className="text-gray-800 font-mono">{result.data.card?.cardNum || "****-****"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">할부개월</span>
                  <span className="text-gray-800">{installment === "00" ? "일시불" : `${parseInt(installment)}개월`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">승인일자</span>
                  <span className="text-gray-800 font-mono">{result.data.approvedAt}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">승인번호</span>
                  <span className="text-blue-600 font-bold font-mono">{result.data.authNum}</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-gray-100">
                <h6 className="font-bold text-gray-800 text-[11px] mb-2 uppercase border-b pb-1">2. 구매 상품 정보</h6>
                <div className="flex justify-between">
                  <span className="text-gray-500">구매 상품</span>
                  <span className="text-gray-800 font-medium">{result.data.goods.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">수량</span>
                  <span className="text-gray-800">{result.data.goods.cnt} 개</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">구매자명</span>
                  <span className="text-gray-800">{result.data.buyer.name}</span>
                </div>
              </div>

              <div className="bg-gray-50 p-2.5 rounded-xl space-y-1.5 border border-gray-100 mt-4">
                <div className="flex justify-between text-gray-500">
                  <span>공급금액</span>
                  <span>{result.data.amt.toLocaleString()} 원</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>부가세 (VAT)</span>
                  <span>{result.data.taxFreeAmt.toLocaleString()} 원</span>
                </div>
                <div className="flex justify-between font-extrabold text-[13px] text-gray-900 border-t border-gray-200/85 pt-1.5 mt-1.5">
                  <span>합계 결제대금</span>
                  <span className="text-emerald-600">{(result.data.amt + result.data.taxFreeAmt).toLocaleString()} 원</span>
                </div>
              </div>

              <p className="text-[9px] text-gray-400 text-center leading-normal pt-2">
                본 전표는 세무 증빙자료로 사용 가능하며, 이노페이(INNOPAY) 웹사이트에서도 조회하실 수 있습니다.<br />
                대행수수료를 포함하는 거래 계약 영수증입니다.
              </p>
            </div>

            <div className="bg-gray-55 px-4 py-3 flex gap-2 border-t border-gray-100">
              <button 
                onClick={() => window.print()}
                className="flex-1 bg-gray-250 hover:bg-gray-300 text-gray-800 font-bold py-2 rounded transition text-center"
              >
                인쇄하기
              </button>
              <button 
                onClick={() => setShowReceipt(false)}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded transition text-center"
              >
                확인 완료
              </button>
            </div>
          </div>
        </div>
      )}
      {/* REAL INNOPAY API FORM CONNECTOR */}
      <form id="innopayPayForm" name="innopayPayForm" method="POST" style={{ display: "none" }}>
        <input type="hidden" name="PayMethod" value={paymentRequest.payMethod} />
        <input type="hidden" name="MID" value={paymentRequest.mid} />
        <input type="hidden" name="MerchantKey" value={merchantKey} />
        <input type="hidden" name="MertKey" value={merchantKey} />
        <input type="hidden" name="GoodsName" value={paymentRequest.goodsName} />
        <input type="hidden" name="goodsName" value={paymentRequest.goodsName} />
        <input type="hidden" name="Amt" value={String(paymentRequest.amt)} />
        <input type="hidden" name="amt" value={String(paymentRequest.amt)} />
        <input type="hidden" name="TaxFreeAmt" value={String(paymentRequest.taxFreeAmt)} />
        <input type="hidden" name="Moid" value={paymentRequest.moid || `WCP_SDK_${Date.now()}`} />
        <input type="hidden" name="moid" value={paymentRequest.moid || `WCP_SDK_${Date.now()}`} />
        <input type="hidden" name="BuyerName" value={paymentRequest.buyerName} />
        <input type="hidden" name="buyerName" value={paymentRequest.buyerName} />
        <input type="hidden" name="BuyerTel" value={paymentRequest.buyerTel} />
        <input type="hidden" name="buyerTel" value={paymentRequest.buyerTel} />
        <input type="hidden" name="BuyerEmail" value={paymentRequest.buyerEmail} />
        <input type="hidden" name="buyerEmail" value={paymentRequest.buyerEmail} />
        <input type="hidden" name="ReturnURL" value={paymentRequest.returnUrl || window.location.origin} />
        <input type="hidden" name="returnUrl" value={paymentRequest.returnUrl || window.location.origin} />
        <input type="hidden" name="GoodsCnt" value={String(paymentRequest.goodsCnt || 1)} />
        <input type="hidden" name="Currency" value={paymentRequest.currency || "KRW"} />
      </form>
    </div>
  );
}
