import React, { useState, useEffect } from "react";
import { PayMethod, PaymentRequest, TransactionRecord, PaymentPlan } from "./types";
import InnopayModal from "./components/InnopayModal";
import CodeGenerator from "./components/CodeGenerator";
import TransactionSearch from "./components/TransactionSearch";
import { 
  CreditCard, 
  Code, 
  Layers, 
  Database, 
  Sparkles, 
  Check, 
  Plus,
  Copy,
  Info,
  ExternalLink,
  Laptop,
  Lock,
  Unlock,
  Trash2,
  Edit,
  Save,
  LogOut,
  Settings,
  Key,
  PlusCircle,
  Undo2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  PhoneCall
} from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"demo" | "builder" | "search" | "admin">("demo");
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // --- Dynamic System State loaded from localStorage ---
  const [sysMid, setSysMid] = useState(() => localStorage.getItem("webcareMid") || "testpay01m");
  const [sysMerchantKey, setSysMerchantKey] = useState(
    () => localStorage.getItem("webcareMerchantKey") || "Ma29gyAFhvv/+e4/AHpV6pISQIvSKziLIbrNoXPbRS5nfTx2DOs8OJve+NzwyoaQ8p9Uy1AN4S1I0Um5v7oNUg=="
  );
  const [adminPass, setAdminPass] = useState(() => localStorage.getItem("webcareAdminPw") || "admin1234");
  
  const [plans, setPlans] = useState<PaymentPlan[]>(() => {
    const saved = localStorage.getItem("webcarePlans");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved plans", e);
      }
    }
    // Default seed plans
    const defaultPlansList: PaymentPlan[] = [
      {
        id: "basic",
        name: "Basic Plan",
        price: 29000,
        vat: 2900,
        features: [
          "월 3회 자율 콘텐츠 업데이트",
          "주간 홈페이지 자동 대피 백업",
          "기본 웹 방화벽 보안 감시 서비스",
          "가속 속도 정밀 최적화 제외 (비보장)",
          "전담 일대일 기술 지원 제외 (비보장)"
        ],
        badge: "",
        icon: "🌱",
        buttonText: "Basic 요금제 시작하기"
      },
      {
        id: "pro",
        name: "Pro Plan",
        price: 59000,
        vat: 5900,
        features: [
          "월 10회 여유로운 업데이트",
          "매일 정시 자동 백업 시스템 가동",
          "프리미엄 쉘 안티바이러스 상시 모니터링",
          "구글 로딩 및 캐싱 최적화 가속 지원",
          "1대1 전담 기술 담당 매니저 지정"
        ],
        badge: "🔥 가장 인기",
        icon: "💎",
        buttonText: "Pro 요금제 즉시 가입"
      },
      {
        id: "enterprise",
        name: "Enterprise Plan",
        price: 129000,
        vat: 12900,
        features: [
          "무제한 회수 완벽 개별 업데이트",
          "실시간 무중단 분산 백업 가이드",
          "프리미엄 하드웨어 DDoS 차단 수트",
          "실시간 다중 CDN 노드 최상위 분산 최적화",
          "24시간 긴급장애 SOS 핫라인 개조"
        ],
        badge: "🚀 추천",
        icon: "🚀",
        buttonText: "Enterprise 도입 상담/등록"
      }
    ];
    localStorage.setItem("webcarePlans", JSON.stringify(defaultPlansList));
    return defaultPlansList;
  });

  // --- Admin Authentication State ---
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(
    () => sessionStorage.getItem("webcareAdminLoggedIn") === "true"
  );
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");

  // --- Admin Plan Edit / Create state ---
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planForm, setPlanForm] = useState<{
    name: string;
    price: number;
    vat: number;
    badge: string;
    icon: string;
    buttonText: string;
    featuresText: string; // single string split by newline
  }>({
    name: "",
    price: 0,
    vat: 0,
    badge: "",
    icon: "💎",
    buttonText: "시작하기",
    featuresText: ""
  });

  // --- Configuration inputs state ---
  const [midInput, setMidInput] = useState(sysMid);
  const [merchantKeyInput, setMerchantKeyInput] = useState(sysMerchantKey);
  const [newPassInput, setNewPassInput] = useState("");
  const [configSuccessMsg, setConfigSuccessMsg] = useState("");

  // Custom link builder state configuration
  const [builderConfig, setBuilderConfig] = useState<PaymentRequest>({
    payMethod: PayMethod.CARD,
    mid: sysMid,
    moid: "",
    goodsName: "WebCare Pro - Pro 플랜",
    goodsCnt: 1,
    amt: 59000,
    taxFreeAmt: 5900,
    buyerName: "홍길동",
    buyerTel: "01012345678",
    buyerEmail: "buyer@email.com",
    returnUrl: "",
    currency: "KRW",
    merchantKey: sysMerchantKey,
    installment: "00"
  });

  // Current active payment request details triggered inside the modal 
  const [activePaymentRequest, setActivePaymentRequest] = useState<PaymentRequest>({
    payMethod: PayMethod.CARD,
    mid: sysMid,
    moid: "",
    goodsName: "",
    goodsCnt: 1,
    amt: 0,
    taxFreeAmt: 0,
    buyerName: "홍길동",
    buyerTel: "01012345678",
    buyerEmail: "buyer@email.com",
    returnUrl: "",
    currency: "KRW",
    merchantKey: sysMerchantKey,
    installment: "00"
  });

  // Keep builderConfig and activePaymentRequest in sync when sysMid/sysMerchantKey updates
  useEffect(() => {
    setBuilderConfig(prev => ({
      ...prev,
      mid: sysMid,
      merchantKey: sysMerchantKey
    }));
  }, [sysMid, sysMerchantKey]);

  // Initial random MOID generation
  useEffect(() => {
    const generateMoid = () => {
      const now = new Date();
      return `WCP${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
    };
    setBuilderConfig(prev => ({
      ...prev,
      moid: generateMoid()
    }));
  }, []);

  const handleTriggerPayment = (req: PaymentRequest) => {
    const now = new Date();
    const freshMoid = `WCP${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
    
    setActivePaymentRequest({
      ...req,
      mid: sysMid,
      merchantKey: sysMerchantKey,
      moid: req.moid || freshMoid
    });
    setIsModalOpen(true);
  };

  const handlePaymentComplete = (record: TransactionRecord) => {
    setTransactions(prev => [record, ...prev]);
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const loadPreset = (name: string, price: number) => {
    const vat = Math.floor(price * 0.1);
    setBuilderConfig(prev => ({
      ...prev,
      goodsName: `WebCare Pro - ${name}`,
      amt: price,
      taxFreeAmt: vat
    }));
  };

  // --- Admin Authentication Handlers ---
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === adminPass) {
      setIsAdminLoggedIn(true);
      setAuthError("");
      setPasswordInput("");
      sessionStorage.setItem("webcareAdminLoggedIn", "true");
    } else {
      setAuthError("비밀번호가 올바르지 않습니다. (기본 비밀번호: admin1234)");
    }
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    sessionStorage.removeItem("webcareAdminLoggedIn");
    if (activeTab === "builder" || activeTab === "admin") {
      setActiveTab("demo");
    }
  };

  // --- Admin Config Management Handlers ---
  const handleSaveConfigs = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("webcareMid", midInput);
    localStorage.setItem("webcareMerchantKey", merchantKeyInput);
    setSysMid(midInput);
    setSysMerchantKey(merchantKeyInput);

    if (newPassInput.trim()) {
      localStorage.setItem("webcareAdminPw", newPassInput);
      setAdminPass(newPassInput);
      setNewPassInput("");
    }

    setConfigSuccessMsg("가맹점 연동 및 관리자 설정 값이 안전하게 업데이트되었습니다.");
    setTimeout(() => setConfigSuccessMsg(""), 3000);
  };

  // --- Plan CRUD Logic ---
  const handleStartCreatePlan = () => {
    setEditingPlanId("new");
    setPlanForm({
      name: "",
      price: 29000,
      vat: 2900,
      badge: "",
      icon: "🌱",
      buttonText: "서비스 신청하기",
      featuresText: "신규 관리 플랜 기능 1\n신규 관리 플랜 기능 2"
    });
  };

  const handleStartEditPlan = (p: PaymentPlan) => {
    setEditingPlanId(p.id);
    setPlanForm({
      name: p.name,
      price: p.price,
      vat: p.vat,
      badge: p.badge || "",
      icon: p.icon || "💎",
      buttonText: p.buttonText || "시작하기",
      featuresText: p.features.join("\n")
    });
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.name.trim()) return;

    let updatedPlans: PaymentPlan[];
    const parsedFeatures = planForm.featuresText
      .split("\n")
      .map(x => x.trim())
      .filter(x => x.length > 0);

    if (editingPlanId === "new") {
      const newPlan: PaymentPlan = {
        id: `plan_${Date.now()}`,
        name: planForm.name,
        price: Number(planForm.price) || 0,
        vat: Number(planForm.vat) || 0,
        features: parsedFeatures,
        badge: planForm.badge.trim() || undefined,
        icon: planForm.icon.trim() || "💎",
        buttonText: planForm.buttonText.trim() || "시작하기"
      };
      updatedPlans = [...plans, newPlan];
    } else {
      updatedPlans = plans.map(p => {
        if (p.id === editingPlanId) {
          return {
            ...p,
            name: planForm.name,
            price: Number(planForm.price) || 0,
            vat: Number(planForm.vat) || 0,
            features: parsedFeatures,
            badge: planForm.badge.trim() || undefined,
            icon: planForm.icon.trim() || "💎",
            buttonText: planForm.buttonText.trim() || "시작하기"
          };
        }
        return p;
      });
    }

    setPlans(updatedPlans);
    localStorage.setItem("webcarePlans", JSON.stringify(updatedPlans));
    setEditingPlanId(null);
  };

  const handleDeletePlan = (id: string) => {
    if (window.confirm("정말로 이 요금제 서비스를 삭제하시겠습니까? (삭제 즉시 랜딩 화면에서도 제외됩니다)")) {
      const updatedPlans = plans.filter(p => p.id !== id);
      setPlans(updatedPlans);
      localStorage.setItem("webcarePlans", JSON.stringify(updatedPlans));
      if (editingPlanId === id) setEditingPlanId(null);
    }
  };

  const handleResetPlansToDefault = () => {
    if (window.confirm("모든 맞춤 계획 일정을 초기 기본 요금제 3종 사양으로 되돌리시겠습니까?")) {
      const defaultPlansList: PaymentPlan[] = [
        {
          id: "basic",
          name: "Basic Plan",
          price: 29000,
          vat: 2900,
          features: [
            "월 3회 자율 콘텐츠 업데이트",
            "주간 홈페이지 자동 대피 백업",
            "기본 웹 방화벽 보안 감시 서비스",
            "가속 속도 정밀 최적화 제외 (비보장)",
            "전담 일대일 기술 지원 제외 (비보장)"
          ],
          badge: "",
          icon: "🌱",
          buttonText: "Basic 요금제 시작하기"
        },
        {
          id: "pro",
          name: "Pro Plan",
          price: 59000,
          vat: 5900,
          features: [
            "월 10회 여유로운 업데이트",
            "매일 정시 자동 백업 시스템 가동",
            "프리미엄 쉘 안티바이러스 상시 모니터링",
            "구글 로딩 및 캐싱 최적화 가속 지원",
            "1대1 전담 기술 담당 매니저 지정"
          ],
          badge: "🔥 가장 인기",
          icon: "💎",
          buttonText: "Pro 요금제 즉시 가입"
        },
        {
          id: "enterprise",
          name: "Enterprise Plan",
          price: 129000,
          vat: 12900,
          features: [
            "무제한 회수 완벽 개별 업데이트",
            "실시간 무중단 분산 백업 가이드",
            "프리미엄 하드웨어 DDoS 차단 수트",
            "실시간 다중 CDN 노드 최상위 분산 최적화",
            "24시간 긴급장애 SOS 핫라인 개조"
          ],
          badge: "🚀 추천",
          icon: "🚀",
          buttonText: "Enterprise 도입 상담/등록"
        }
      ];
      setPlans(defaultPlansList);
      localStorage.setItem("webcarePlans", JSON.stringify(defaultPlansList));
      setEditingPlanId(null);
    }
  };

  // --- Clean Up Session History (Admin Only) ---
  const handleClearTransactions = () => {
    if (window.confirm("현재 세션 카드결제 로그 장부를 전부 비우시겠습니까?")) {
      setTransactions([]);
    }
  };

  return (
    <div id="webcare-app-root" className="min-h-screen bg-[#0a0a0f] text-gray-200 selection:bg-blue-600/30 font-sans leading-relaxed pb-8">
      
      {/* BACKGROUND DECORATIVE GRADIENT */}
      <div className="absolute top-0 inset-x-0 h-[500px] pointer-events-none overflow-hidden z-0 bg-radial-[circle_at_50%_0%] from-blue-900/15 via-transparent to-transparent"></div>

      {/* HEADER SECTION WITH INTEGRATED TABS */}
      <header className="relative z-10 sticky top-0 bg-[#0c0c14]/85 backdrop-blur-md border-b border-gray-800/65">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-blue-600 to-indigo-500 text-white p-2 rounded-xl shadow-lg shadow-blue-500/10">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display text-xl sm:text-2xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">
                WebCare Pay
              </span>
              <span className="ml-2 text-[9px] uppercase font-bold text-blue-400/90 tracking-widest border border-blue-900/60 bg-blue-950/40 px-1.5 py-0.5 rounded hidden sm:inline-block">
                Innopay Easy-Link Sandbox
              </span>
            </div>
          </div>

          {/* SATELLITE TABS NAVIGATION */}
          <nav className="flex space-x-1 bg-[#171724] border border-gray-850 p-1 rounded-xl items-center text-xs">
            <button
              onClick={() => setActiveTab("demo")}
              className={`px-3 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                activeTab === "demo"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-900/10"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              <span className="hidden md:inline">자사 서비스 페이지 </span>데모
            </button>
            
            <button
              onClick={() => setActiveTab("builder")}
              className={`px-3 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                activeTab === "builder"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-900/10"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              링크 & 태그 생성
            </button>

            <button
              onClick={() => setActiveTab("search")}
              className={`px-3 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "search"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-900/10"
                  : "text-gray-400 hover:text-white relative"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              거래 조회
              {transactions.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-emerald-500 text-black text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-[#171724]">
                  {transactions.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("admin")}
              className={`px-3 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                activeTab === "admin"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-900/10"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              관리자 설정
              {isAdminLoggedIn ? (
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping ml-0.5"></span>
              ) : (
                <Lock className="w-2.5 h-2.5 text-gray-500" />
              )}
            </button>
          </nav>

          {/* ACTIVE ADMIN MODE BADGE */}
          {isAdminLoggedIn && (
            <button 
              onClick={handleAdminLogout}
              className="hidden lg:flex items-center gap-1.5 text-[10px] bg-red-950/40 border border-red-900/50 hover:bg-red-900/30 text-red-400 px-2.5 py-1 rounded-lg transition cursor-pointer"
              title="관리자 로그아웃"
            >
              <LogOut className="w-3 h-3" />
              관리자 로그아웃
            </button>
          )}
        </div>
      </header>

      {/* CORE DISPLAY CONTENT */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* ========================================================= */}
        {/* TAB 1: WEBCARE PRO LANDING SERVICE PAGE SIMULATION        */}
        {/* ========================================================= */}
        {activeTab === "demo" && (
          <div className="space-y-12 animate-fade-in" id="demo-tab-content">
            
            {/* STICKY SANDBOX HELPER BAR */}
            <div className="bg-[#12141c] border border-blue-900/45 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-lg shadow-black/20">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/10 text-blue-400 p-2.5 rounded-full border border-blue-900/40">
                  <Info className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                    회사 홈페이지 내 결제 탑재 예시
                  </h4>
                  <p className="text-xs text-gray-400 mt-0.5">
                    아래는 자사 서비스인 <span className="text-blue-400 font-bold">WebCare Pro</span> 홈페이지 환경입니다. 각 요금제 하단에 <strong>단일 결제 링크 및 태그</strong>가 온전히 구현되었습니다.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button
                  onClick={() => setActiveTab("builder")}
                  className="flex-1 md:flex-initial bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:from-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow shadow-blue-950 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Code className="w-4 h-4" />
                  스마트 링크 생성기로
                </button>
              </div>
            </div>

            {/* HERO SEGMENT PRECISELY STYLED */}
            <div className="text-center py-12 md:py-20 relative overflow-hidden rounded-3xl border border-gray-900 bg-gray-950/50">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"></div>
              
              <div className="relative z-10 max-w-3xl mx-auto px-4">
                <div className="inline-flex items-center gap-2 bg-blue-950/50 border border-blue-700/30 px-3.5 py-1 rounded-full text-xs text-blue-400 font-semibold tracking-wider mb-6">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  홈페이지 관리의 새로운 기준
                </div>
                <h1 className="font-display text-5xl md:text-8xl tracking-tight text-white leading-none">
                  YOUR SITE<br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-emerald-400">
                    ALWAYS PERFECT
                  </span>
                </h1>
                <p className="text-sm md:text-lg text-gray-400 max-w-xl mx-auto mt-6 leading-relaxed">
                  홈페이지 운영의 모든 것을 우리가 관리합니다.<br />
                  업데이트, 보안, 백업, 속도 최적화까지 — 오직 링크 하나로 이노페이 결제 등록.
                </p>
                <div className="flex justify-center gap-3 mt-8">
                  <a 
                    href="#plans-section"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById("plans-section")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-6 py-3 rounded-xl hover:shadow-[0_0_20px_rgba(79,140,255,0.3)] transition shrink-0 text-xs sm:text-sm cursor-pointer"
                  >
                    합리적 요금제 보기
                  </a>
                  <button 
                    onClick={() => {
                      handleTriggerPayment({
                        payMethod: PayMethod.CARD,
                        mid: sysMid,
                        moid: "",
                        goodsName: "WebCare Pro - 긴급 상담 온보딩권",
                        goodsCnt: 1,
                        amt: 10000,
                        taxFreeAmt: 1000,
                        buyerName: "상담 희망자",
                        buyerTel: "01099998888",
                        buyerEmail: "support_buyer@test.com",
                        returnUrl: "",
                        currency: "KRW",
                        merchantKey: sysMerchantKey,
                        installment: "00"
                      });
                    }}
                    className="bg-transparent border border-gray-800 text-gray-300 font-bold px-6 py-3 rounded-xl hover:border-blue-500 hover:bg-blue-900/5 transition text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    긴급 1회 온보딩 상담 신청 (1만원)
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* SERVICE CORE FEATURES */}
            <div className="space-y-8" id="features-section">
              <div className="text-center">
                <span className="text-[10px] uppercase font-black text-blue-500 tracking-widest">Why WebCare Pro</span>
                <h2 className="font-display text-3xl sm:text-5xl text-white tracking-widest mt-1">전문가가 관리하는 프리미엄 홈페이지</h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-2">기술적인 복잡함은 전혀 신경 쓸 필요 없습니다.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  { icon: "🔄", title: "정기 콘텐츠 업데이트", desc: "게시물, 이미지, 메뉴판, 이벤트 상세 페이지 등 원하는 내용을 월단위 조율 교체합니다." },
                  { icon: "🛡️", title: "보안 & 악성코드 모니터링", desc: "24시간 백엔드 위협 스캔 및 화이트 해킹 방어벽을 통해 고객 데이터를 무결 보전합니다." },
                  { icon: "💾", title: "자동 백업 시스템", desc: "매장 DB 및 미디어 원본 리액트 에셋까지 매일 저녁 자동 스토리지 분산 백업합니다." },
                  { icon: "⚡", title: "속도 가속 최적화", desc: "이미지 무손실 압축, 정적 캐싱 로직 설정, 글로벌 CDN 연동 등 속도를 쾌적 증강합니다." },
                  { icon: "📊", title: "월간 방문자 성과 리포트", desc: "검색 유입, 페이지 이탈률, 방문량 등 유의미한 구글 트래커를 핵심 요약하여 전해드립니다." },
                  { icon: "🎧", title: "전담 매니저 배정 기술 지원", desc: "전용 카카오 채널 및 유선 채널을 배정하여 긴급 장애 시 실시간 해결 솔루션을 제안합니다." }
                ].map((x, idx) => (
                  <div key={idx} className="bg-[#12141c] border border-gray-850 hover:border-blue-900/40 p-6 rounded-2xl transition duration-200">
                    <div className="text-3xl mb-4">{x.icon}</div>
                    <h3 className="text-sm sm:text-base font-bold text-white mb-2">{x.title}</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">{x.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* DYNAMIC PRICING PLANS SECTION (REFLECTS ADMIN PLANS CRUD IN REAL-TIME) */}
            <div className="space-y-8 py-8" id="plans-section">
              <div className="text-center">
                <span className="text-[10px] uppercase font-black text-blue-500 tracking-widest">WebCare Plans</span>
                <h2 className="font-display text-4xl sm:text-6xl text-white tracking-widest mt-1">
                  합리적인 플랜 요금제
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-2">
                  관리자 환경에서 이 요금제들의 구성, 금액, 혜택 항목을 즉각 추가, 수정 및 삭제 관리할 수 있습니다.
                </p>
              </div>

              {plans.length === 0 ? (
                <div className="bg-[#12141c] border border-dashed border-gray-850 p-12 text-center rounded-3xl max-w-xl mx-auto">
                  <Database className="w-10 h-10 text-gray-600 mx-auto mb-4" />
                  <p className="text-sm text-gray-300">표시할 활성 요금제 플랜이 없습니다.</p>
                  <p className="text-xs text-gray-500 mt-2">우린 관리자 설정 탭에서 새로운 요금제를 마음껏 설계 등록할 수 있습니다.</p>
                  <button 
                    onClick={() => setActiveTab("admin")} 
                    className="mt-4 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2 px-4 rounded-xl cursor-pointer"
                  >
                    관리자 로그인하여 기본값 복원하기
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
                  {plans.map((p) => (
                    <div 
                      key={p.id} 
                      className={`bg-[#12141c] border rounded-3xl p-8 flex flex-col justify-between relative transition duration-200 hover:shadow-2xl ${
                        p.badge 
                          ? "border-2 border-blue-500 shadow-xl shadow-blue-500/5 ring-1 ring-blue-500/10" 
                          : "border-gray-850 hover:border-gray-800"
                      }`}
                    >
                      {p.badge && (
                        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-black tracking-widest px-3 py-1 rounded-full uppercase shadow">
                          {p.badge}
                        </span>
                      )}
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider flex items-center gap-1.5 bg-[#171724] px-2.5 py-1 rounded-lg border border-gray-800">
                            <span className="text-xs">{p.icon}</span> {p.name}
                          </span>
                        </div>
                        
                        <div className="font-display text-4xl text-white font-black mt-4">
                          {p.price.toLocaleString()}<span className="text-xs font-sans font-normal text-gray-500"> 원</span>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-1">/ 월 (부가세 {p.vat.toLocaleString()}원 별도)</p>
                        <hr className="border-gray-850/80 my-5" />
                        
                        <ul className="space-y-3 text-xs text-gray-300">
                          {p.features.map((f, fIdx) => {
                            const isLineThrough = f.includes("제외");
                            return (
                              <li key={fIdx} className={`flex items-center gap-1.5 ${isLineThrough ? 'text-gray-600 line-through' : ''}`}>
                                {isLineThrough ? (
                                  <Plus className="w-3 h-3 rotate-45 shrink-0 text-gray-600" />
                                ) : (
                                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                )}
                                <span className="break-all">{f}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <div className="mt-8">
                        <button
                          onClick={() => handleTriggerPayment({
                            payMethod: PayMethod.CARD,
                            mid: sysMid,
                            moid: "",
                            goodsName: `WebCare Pro - ${p.name}`,
                            goodsCnt: 1,
                            amt: p.price,
                            taxFreeAmt: p.vat,
                            buyerName: "가입인증자",
                            buyerTel: "01012345678",
                            buyerEmail: "pay_buyer@test.com",
                            returnUrl: "",
                            currency: "KRW",
                            merchantKey: sysMerchantKey,
                            installment: "00"
                          })}
                          className={`w-full font-bold py-3 px-4 rounded-xl transition text-xs select-none cursor-pointer ${
                            p.badge 
                              ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 hover:shadow-[0_0_15px_rgba(79,140,255,0.25)] text-white" 
                              : "bg-[#1b1c26] hover:bg-[#252636] border border-gray-800 hover:border-gray-750 text-white"
                          }`}
                        >
                          {p.buttonText || `${p.name} 신청하기`}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* BRAND ACCORDION FAQ SEGMENT */}
            <div className="max-w-3xl mx-auto space-y-4 py-8" id="faq-section">
              <div className="text-center mb-8">
                <span className="text-[10px] uppercase font-black text-blue-500 tracking-widest">FAQ</span>
                <h3 className="font-display text-3xl text-white tracking-widest mt-1">자주 묻는 질문</h3>
              </div>

              {[
                { q: "정말로 어떠한 서비스페이지에도 링크만 붙여 연동이 가능한가요?", a: "네, 맞습니다. 당사가 개발한 Innopay 연동 링크 방식은 정적 웹사이트(HTML), 워드프레스, 카페24, 스프링, 또는 단축 메신저 링크 어디든지 생성된 고유의 파라미터 URL을 걸거나, JS Embedded SDK 태그를 button/a에 태그하는 것만으로 결제 모달 팝업이 즉시 표출되도록 경량화 설계되었습니다." },
                { q: "최소 약정 계약 기간이 존재하나요?", a: "기본 계약 단위는 1개월 정기 월정액 결제 형태로 운영됩니다. 원하지 않으시는 경우, 마이페이지 결제 장부 연동에서 자유롭게 즉시 해지 신청 가능해 대행 PG 계약 리스크가 없습니다." },
                { q: "결제한 가맹 계약 금액의 부가세 세무 증빙 처리가 연동되나요?", a: "그럼요. 이노페이 결제 모달 팝업을 성공 완료하면 보여지는 '매출 전표 영수증'을 인쇄하시거나, 이메일로 발행되는 세무 확인서를 국세청에 등록하시는 것만으로 부가세 공제용 증빙 처리가 매끄럽게 호환 연동 완료됩니다." }
              ].map((item, idx) => (
                <div key={idx} className="bg-[#12141c] border border-gray-850 rounded-2xl overflow-hidden transition">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full py-4.5 px-6 font-bold text-xs sm:text-sm text-left text-gray-200 hover:text-white flex justify-between items-center outline-none select-none cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="text-lg text-gray-550 transition-transform duration-150 font-mono">
                      {openFaq === idx ? "−" : "+"}
                    </span>
                  </button>
                  <div 
                    className={`px-6 text-xs text-gray-400 leading-relaxed overflow-hidden transition-all duration-300 ease-in-out ${
                      openFaq === idx ? "max-h-[140px] pb-5 pt-1 border-t border-gray-850/60" : "max-h-0"
                    }`}
                  >
                    {item.a}
                  </div>
                </div>
              ))}
            </div>

            {/* BRANDED PREMIUM FOOTER */}
            <footer className="border-t border-gray-850 pt-10 pb-6 text-center text-gray-500 text-xs mt-12">
              <span className="font-display text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300 select-none tracking-widest block mb-3">
                WebCare Pro
              </span>
              <p className="mb-2">홈페이지 운영 관리 전문 솔루션 | (주)웹케어프로 | 사업자등록인증: 120-80-00000</p>
              <p className="mb-4">서울특별시 강남구 테헤란로 123 | 고객센터 기술 지원팀: 02-1234-5678</p>
              <p className="text-[10px] text-gray-650">© 2026 WebCare Pro & Innopay Gateway Sandbox. All rights reserved.</p>
            </footer>

          </div>
        )}

        {/* ========================================================= */}
        {/* TABS THAT REQUIRE ADMIN LOGIN                             */}
        {/* ========================================================= */}
        {(activeTab === "builder" || activeTab === "admin") && !isAdminLoggedIn && (
          <div className="max-w-md mx-auto py-12 animate-fade-in" id="admin-login-segment">
            <div className="bg-[#13131a] rounded-2xl border border-gray-850 p-8 shadow-2xl space-y-6 text-center relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500"></div>
              
              <div className="mx-auto bg-blue-500/10 text-blue-400 p-4 rounded-full border border-blue-900/40 w-16 h-16 flex items-center justify-center">
                <Lock className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-lg font-black text-white">관리자 인증이 필요합니다</h3>
                <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
                  가맹점 계정 연동 정보 수립, 요금제 데이터 CRUD 작업 및 생성기는 관리자 승인 이후에만 보완 접근 가능합니다.
                </p>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-4 text-left">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">관리자 보안 비밀번호</label>
                  <input 
                    type="password" 
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="비밀번호 입력"
                    autoFocus
                    className="w-full bg-[#1c1c28] border border-gray-800 rounded-xl px-4 py-3 text-xs text-white focus:border-blue-500 outline-none text-center font-mono tracking-widest"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-red-400 text-center bg-red-950/20 border border-red-900/30 py-2 px-3 rounded-lg">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-lg shadow-blue-900/20"
                >
                  보안 로그인 승인
                </button>
              </form>

              <div className="bg-gray-950/50 rounded-xl p-3 border border-gray-850 text-left text-[11px] text-gray-500 space-y-1">
                <span className="font-bold text-gray-400 block mb-1">🔐 힌트 안내</span>
                <p>• 초기 세팅값 비밀번호는 <strong>admin1234</strong> 입니다.</p>
                <p>• 로그인 이후 비밀번호를 즉시 변경 보강할 수 있습니다.</p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: DYNAMIC CONSOLE BUILDER / PAYMENT CONFIGURATOR    */}
        {/* ========================================================= */}
        {activeTab === "builder" && isAdminLoggedIn && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in" id="builder-tab-content">
            
            {/* PARAMETRIC CUSTOMIZER FORM */}
            <div className="lg:col-span-6 bg-[#13131a] rounded-2xl border border-gray-850 p-6 shadow-xl space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-400" />
                    맞춤 결제 파라미터 세팅
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    원하는 상품 정보를 설정하면 다이렉트 이노페이 아웃링크 주소와 onclick 임베디드 코드가 실시간 자동 빌드됩니다.
                  </p>
                </div>
                <div className="bg-emerald-950/30 text-emerald-400 border border-emerald-900/50 px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1">
                  <Unlock className="w-3 h-3" />
                  승인 완료
                </div>
              </div>

              {/* QUICK LOAD PRESETS FROM DYNAMIC CRUD PLANS */}
              <div className="bg-gray-950/40 p-3 rounded-xl border border-gray-800/80">
                <span className="text-[10px] uppercase font-black text-gray-500 block mb-2">활성 요금제 빠른 세팅</span>
                <div className="flex flex-wrap gap-2">
                  {plans.map((p) => (
                    <button 
                      key={p.id}
                      onClick={() => loadPreset(p.name, p.price)}
                      className="bg-gray-900 hover:bg-gray-800 border border-gray-850 hover:border-gray-750 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-300 transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>{p.icon}</span> {p.name} ({(p.price / 10000).toFixed(1)}만)
                    </button>
                  ))}
                  <button 
                    onClick={() => loadPreset("상담 정식 지원 티켓", 10000)}
                    className="bg-gray-900 hover:bg-gray-800 border border-gray-850 hover:border-gray-755 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-400 transition cursor-pointer"
                  >
                    📞 긴급 1회 (1만)
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {/* MID & MERCHANT KEY (Pulls from active global configs) */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">가맹점 상용 ID (MID)</label>
                    <input 
                      type="text" 
                      disabled
                      value={sysMid}
                      className="w-full bg-gray-950/80 border border-gray-850 rounded-xl px-3.5 py-2.5 text-xs text-gray-400 font-mono cursor-not-allowed"
                    />
                    <span className="text-[9px] text-gray-500 mt-0.5 block">관리자 설정 탭에서 변경 가능</span>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">선호 결제수단</label>
                    <select
                      value={builderConfig.payMethod}
                      onChange={(e) => setBuilderConfig({...builderConfig, payMethod: e.target.value as PayMethod})}
                      className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-blue-500 outline-none cursor-pointer"
                    >
                      <option value={PayMethod.CARD}>CARD (신용카드)</option>
                      <option value={PayMethod.BANK}>BANK (계좌이체)</option>
                      <option value={PayMethod.VBANK}>VBANK (무통장가상)</option>
                      <option value={PayMethod.EPAY}>EPAY (간편결제)</option>
                    </select>
                  </div>
                </div>

                {/* GOODS DETAILS */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">결제 상품명 (goodsName)</label>
                    <input 
                      type="text" 
                      value={builderConfig.goodsName}
                      onChange={(e) => setBuilderConfig({...builderConfig, goodsName: e.target.value})}
                      placeholder="예: 유지보수 프로 6개월"
                      className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:border-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">상품 수량</label>
                    <input 
                      type="number" 
                      min={1}
                      value={builderConfig.goodsCnt}
                      onChange={(e) => setBuilderConfig({...builderConfig, goodsCnt: parseInt(e.target.value) || 1})}
                      className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:border-blue-500 outline-none text-center"
                    />
                  </div>
                </div>

                {/* PRICE CALCULATION & TAXFREEAMT */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">기본 상품 단가 (amt)</label>
                    <input 
                      type="number" 
                      value={builderConfig.amt}
                      onChange={(e) => {
                        const amtVal = parseInt(e.target.value) || 0;
                        setBuilderConfig({...builderConfig, amt: amtVal, taxFreeAmt: Math.floor(amtVal * 0.1)});
                      }}
                      className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-xl px-3.5 py-2.5 text-xs text-emerald-400 font-mono focus:border-emerald-500 outline-none text-right"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">부가세 (10% 자동안내)</label>
                    <input 
                      type="number" 
                      value={builderConfig.taxFreeAmt}
                      onChange={(e) => setBuilderConfig({...builderConfig, taxFreeAmt: parseInt(e.target.value) || 0})}
                      className="w-full bg-gray-900 border border-gray-850 rounded-xl px-3.5 py-2.5 text-xs text-gray-400 font-mono text-right"
                    />
                  </div>
                </div>

                {/* BUYER INFORMATION */}
                <div className="border-t border-gray-850 pt-4 mt-2 space-y-4">
                  <span className="text-[10px] uppercase font-black text-indigo-400 tracking-wider block">구매자 기본 정보 매핑</span>
                  
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5">이름</label>
                      <input 
                        type="text" 
                        value={builderConfig.buyerName}
                        onChange={(e) => setBuilderConfig({...builderConfig, buyerName: e.target.value})}
                        className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 text-center">휴대폰 번호</label>
                      <input 
                        type="text" 
                        value={builderConfig.buyerTel}
                        onChange={(e) => setBuilderConfig({...builderConfig, buyerTel: e.target.value})}
                        className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-xl px-3 py-2.5 text-xs text-white outline-none font-mono text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1.5 font-mono">E-Mail</label>
                      <input 
                        type="email" 
                        value={builderConfig.buyerEmail}
                        onChange={(e) => setBuilderConfig({...builderConfig, buyerEmail: e.target.value})}
                        className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SIMULATION TEST TRIGGER ACTION BUTTON */}
              <div className="border-t border-gray-850/80 pt-5">
                <button
                  onClick={() => handleTriggerPayment(builderConfig)}
                  className="w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-500 active:from-blue-700 active:to-indigo-700 text-white font-bold py-3.5 px-4 rounded-xl transition duration-150 text-xs sm:text-sm shadow-xl shadow-blue-900/15 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 animate-spin-slow" />
                  설정된 값으로 [이노페이 모달창 실행] 테스트하기
                </button>
                <span className="block text-center text-[10px] text-gray-500 mt-2 font-mono">
                  총 청구금액: {(builderConfig.amt + builderConfig.taxFreeAmt).toLocaleString()}원 (VAT포함)
                </span>
              </div>
            </div>

            {/* LIVE DISPLAY EMBED AND CODE GENERATOR */}
            <div className="lg:col-span-6 space-y-6">
              <CodeGenerator 
                paymentRequest={builderConfig} 
                appUrl={window.location.origin} 
              />

              {/* SECURE HIGHLIGHT INFO CARD */}
              <div className="bg-blue-950/20 border border-blue-900/35 rounded-2xl p-5 flex gap-4 text-xs">
                <Lock className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
                <div>
                  <span className="font-bold text-white block">이노페이 보안 검증 권고</span>
                  <p className="text-gray-400 leading-relaxed mt-1">
                    인증 대행 승인을 보낼 때는 가맹점 서버 계정에서 개인 암호화 서명값인 <span className="text-blue-400 font-mono">Merchant-Key</span>를 헤더에 포함해 API 토큰을 발급받아야 위변조가 방지됩니다. 본 샌드박스는 이노페이 API 규격 흐름과 완전히 동일하도록 사전 구현되어 비즈니스 로직을 즉각 검정 가능합니다.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: TRANSACTION ARCHIVES AND SEARCH SANDBOX            */}
        {/* ========================================================= */}
        {activeTab === "search" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in" id="search-tab-content">
            
            {/* SEARCH FORMS */}
            <div className="lg:col-span-7">
              <TransactionSearch transactions={transactions} />
            </div>

            {/* LIVE SESSIONS MONITOR LEDGER */}
            <div className="lg:col-span-5 bg-[#13131a] rounded-2xl border border-gray-850 p-6 shadow-xl space-y-5">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-tight flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-blue-400" />
                    현재 세션 실시간 로그 결제 장부
                  </h4>
                  <p className="text-xs text-gray-400 mt-1">
                    이번 샌드박스 세션 동안 발생한 실시간 카드/계좌이체 성공 내역입니다. 아래 일련번호를 클릭해 좌측 검색창에 즉시 입력 조회해 보세요.
                  </p>
                </div>
                {isAdminLoggedIn && transactions.length > 0 && (
                  <button 
                    onClick={handleClearTransactions}
                    className="text-[10px] text-red-400 font-bold border border-red-950 hover:bg-red-950/40 px-2 py-1 rounded transition cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    내역 비우기
                  </button>
                )}
              </div>

              {transactions.length === 0 ? (
                <div className="bg-gray-950/40 border border-dashed border-gray-850 rounded-xl py-12 px-4 text-center">
                  <Info className="w-8 h-8 text-gray-600 mx-auto mb-3" />
                  <p className="text-xs text-gray-400 font-medium">아직 발생한 실시간 결제 승인이 없습니다.</p>
                  <button
                    onClick={() => setActiveTab("demo")}
                    className="text-xs text-blue-400 font-bold hover:underline mt-2 inline-block cursor-pointer"
                  >
                    홈페이지 데모 가입으로 수수료 결제해보기 →
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
                  {transactions.map((t, idx) => (
                    <div 
                      key={idx} 
                      className={`p-3.5 rounded-xl border transition ${
                        t.success 
                          ? "bg-emerald-950/15 border-emerald-900/30 hover:border-emerald-900/60" 
                          : "bg-red-950/15 border-red-900/30 hover:border-red-900/60"
                      }`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                          t.success 
                            ? "bg-emerald-900/30 text-emerald-400 border border-emerald-800/40" 
                            : "bg-red-900/30 text-red-400 border border-red-800/40"
                        }`}>
                          {t.success ? "Approved" : "Failed"}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">{t.timestamp}</span>
                      </div>

                      <div className="text-xs space-y-1.5 text-gray-400 border-b border-gray-850/60 pb-2 mb-2">
                        <div className="flex justify-between">
                          <span>상품명</span>
                          <span className="text-gray-200 font-bold">{t.data.goods.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>결제액 (VAT포함)</span>
                          <span className="text-white font-mono font-bold">{(t.data.amt + t.data.taxFreeAmt).toLocaleString()}원</span>
                        </div>
                        <div className="flex justify-between">
                          <span>구매자</span>
                          <span className="text-gray-300">{t.data.buyer.name} ({t.data.payMethod})</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-gray-500 font-mono">TID (거래키)</span>
                          <button
                            onClick={() => handleCopyText(t.data.tid, `tid-${idx}`)}
                            className="text-[9px] text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            {copiedText === `tid-${idx}` ? (
                              <span className="text-emerald-400">복사 완료</span>
                            ) : (
                              <>
                                <Copy className="w-2.5 h-2.5" />
                                <span>TID 복사</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-[10px] font-mono select-all break-all bg-black/40 px-2 py-1 rounded text-gray-400">{t.data.tid}</p>

                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[10px] text-gray-500 font-mono">MOID (주문키)</span>
                          <button
                            onClick={() => handleCopyText(t.data.moid, `moid-${idx}`)}
                            className="text-[9px] text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            {copiedText === `moid-${idx}` ? (
                              <span className="text-emerald-400">복사 완료</span>
                            ) : (
                              <>
                                <Copy className="w-2.5 h-2.5" />
                                <span>MOID 복사</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-[10px] font-mono select-all break-all bg-black/40 px-2 py-1 rounded text-gray-400">{t.data.moid}</p>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: ACTIVE ADMIN CRUD PANEL & SYSTEMS CONFIGS           */}
        {/* ========================================================= */}
        {activeTab === "admin" && isAdminLoggedIn && (
          <div className="space-y-8 animate-fade-in" id="admin-settings-tab-content">
            
            {/* STYLED GRID FOR CREDENTIALS SETTINGS AND PLANS CRUD */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* LEFT COLUMN: CRITICAL MERCHANT KEYS READ & WRITE */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-[#13131a] border border-gray-850 rounded-2xl p-6 shadow-xl space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Key className="w-4.5 h-4.5 text-blue-400" />
                      이노페이 연동 및 보안 상세 설정
                    </h3>
                    <p className="text-[11px] text-gray-400 mt-1">
                      결제 모달 연동에 활용할 상점 MID ID와 서명 암호키값을 관리하고 관리자 암호를 수정합니다.
                    </p>
                  </div>

                  <form onSubmit={handleSaveConfigs} className="space-y-4 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 mb-1">상점 ID (MID)</label>
                      <input 
                        type="text"
                        value={midInput}
                        onChange={(e) => setMidInput(e.target.value)}
                        className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 mb-1">가맹점 서명키 (Merchant-Key)</label>
                      <textarea 
                        rows={3}
                        value={merchantKeyInput}
                        onChange={(e) => setMerchantKeyInput(e.target.value)}
                        className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white font-mono break-all leading-normal text-[10px]"
                      />
                    </div>

                    <div className="border-t border-gray-850 pt-4">
                      <label className="block text-[11px] font-bold text-gray-400 mb-1">관리자 비밀번호 변경</label>
                      <input 
                        type="password"
                        value={newPassInput}
                        onChange={(e) => setNewPassInput(e.target.value)}
                        placeholder="새 비밀번호 입력 (공란 유지 시 미변경)"
                        className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white font-mono"
                      />
                    </div>

                    {configSuccessMsg && (
                      <p className="text-[11px] text-emerald-400 font-medium text-center bg-emerald-950/20 border border-emerald-900/30 py-2 px-3 rounded-lg">
                        {configSuccessMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full bg-[#1b1c26] border border-blue-900/50 hover:bg-blue-950/20 text-blue-400 font-bold py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      설정 값 저장하기
                    </button>
                  </form>
                </div>

                {/* SECURE CARD ENFORCING CONTROLS */}
                <div className="bg-[#121415] border border-gray-850 rounded-2xl p-5 space-y-3">
                  <span className="text-[11px] font-black text-indigo-400 tracking-wider block uppercase">관리 시스템 복구</span>
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    실수로 요금제 내용을 영구 잘못 가공한 경우, 아래 복원 버튼을 실행하여 신속하게 원본 3대 플랜 기본 스펙 세트로 되돌릴 수 있습니다.
                  </p>
                  <button
                    onClick={handleResetPlansToDefault}
                    className="w-full bg-red-950/30 border border-red-900/40 hover:bg-red-900/20 text-red-400 font-bold py-2 rounded-lg text-[11px] transition cursor-pointer"
                  >
                    요금제 데이터셋 전체 초기 복원
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN: PAYMENT PLANS CRUD MANAGEMENT */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* HEAD DETAILS */}
                <div className="bg-[#13131a] border border-gray-850 rounded-2xl p-6 shadow-xl space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-black text-white flex items-center gap-2">
                        <Layers className="w-5 h-5 text-indigo-400" />
                        회사 플랜 요금제 CRUD 관리 패널
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        자사 서비스 결제 플랜을 추가(C), 조회(R), 수정(U), 삭제(D)합니다. 저장 즉시 메인 페이지에 실시간 연동 업데이트됩니다.
                      </p>
                    </div>
                    {editingPlanId === null && (
                      <button
                        onClick={handleStartCreatePlan}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-black px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        새로운 요금제 생성 (Create)
                      </button>
                    )}
                  </div>

                  {/* FORM INTERACTIVE SEGMENT (CREATION AND UPDATE) */}
                  {editingPlanId !== null && (
                    <div className="bg-gray-950/60 rounded-2xl p-5 border border-indigo-950/50 space-y-4 animate-fade-in">
                      <div className="flex justify-between items-center border-b border-gray-850 pb-3">
                        <span className="text-xs font-bold text-indigo-400 flex items-center gap-1">
                          <Edit className="w-3.5 h-3.5" />
                          {editingPlanId === "new" ? "새 요금제 플랜 정보 기입 (Create)" : "플랜 세부스펙 수정하기 (Update)"}
                        </span>
                        <button
                          onClick={() => setEditingPlanId(null)}
                          className="text-xs text-gray-500 hover:text-white flex items-center gap-0.5 cursor-pointer"
                        >
                          <Undo2 className="w-3 h-3" />
                          취소하기
                        </button>
                      </div>

                      <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-gray-400 mb-1">플랜명</label>
                            <input 
                              type="text"
                              required
                              value={planForm.name}
                              onChange={(e) => setPlanForm({...planForm, name: e.target.value})}
                              placeholder="예: Basic Plan, Premium"
                              className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-400 mb-1">아이콘 이모지</label>
                            <input 
                              type="text"
                              required
                              value={planForm.icon}
                              onChange={(e) => setPlanForm({...planForm, icon: e.target.value})}
                              placeholder="예: 🌱, 💎, 🚀"
                              className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white outline-none text-center"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-400 mb-1">버튼 멘트</label>
                            <input 
                              type="text"
                              required
                              value={planForm.buttonText}
                              onChange={(e) => setPlanForm({...planForm, buttonText: e.target.value})}
                              placeholder="예: 요금제 즉시 가입"
                              className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-gray-400 mb-1">월 정기 금액 (AMT)</label>
                            <input 
                              type="number"
                              required
                              value={planForm.price}
                              onChange={(e) => {
                                const priceVal = Number(e.target.value) || 0;
                                setPlanForm({...planForm, price: priceVal, vat: Math.floor(priceVal * 0.1)});
                              }}
                              className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-emerald-400 font-mono text-right outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-400 mb-1">청구 부가세 (10% 사후조정)</label>
                            <input 
                              type="number"
                              required
                              value={planForm.vat}
                              onChange={(e) => setPlanForm({...planForm, vat: Number(e.target.value) || 0})}
                              className="w-full bg-gray-900 border border-gray-850 rounded-lg px-3 py-2 text-gray-400 font-mono text-right"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-400 mb-1">인기/강조 배지 텍스트 (옵션)</label>
                            <input 
                              type="text"
                              value={planForm.badge}
                              onChange={(e) => setPlanForm({...planForm, badge: e.target.value})}
                              placeholder="예: 🔥 가장 인기, ⚡ 할인 중"
                              className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-gray-400 mb-1">
                            요금제 전문 기능 혜택 리스트 (한 줄에 하나씩 가용 혜택 등록, '제외' 포함 시 자동 사선 처리)
                          </label>
                          <textarea 
                            rows={4}
                            required
                            value={planForm.featuresText}
                            onChange={(e) => setPlanForm({...planForm, featuresText: e.target.value})}
                            placeholder="예:&#13;콘텐츠 업데이트 무결 보장&#13;24시간 쉘 위협 모니터링&#13;로딩 가속 최적화 제외 (비보장)"
                            className="w-full bg-[#1c1c28] border border-gray-800 rounded-lg px-3 py-2 text-white leading-relaxed"
                          />
                        </div>

                        <div className="flex gap-2 justify-end pt-2">
                          <button
                            type="button"
                            onClick={() => setEditingPlanId(null)}
                            className="bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                          >
                            닫기
                          </button>
                          <button
                            type="submit"
                            className="bg-indigo-600 hover:bg-indigo-505 text-white font-bold px-5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            플랜 데이터 동기화 저장
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* ACTIVE LIST DISPLAY (READ & DELETE) */}
                  <div className="space-y-4">
                    <span className="text-[11px] font-black text-gray-500 block uppercase">
                      현재 등록 가용 요금제 리스트 ({plans.length}개 활성 세트)
                    </span>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {plans.map((p) => (
                        <div key={p.id} className="bg-gray-950/40 border border-gray-850 rounded-2xl p-4.5 flex justify-between items-start hover:border-indigo-900/30 transition">
                          <div className="space-y-1.5 max-w-[70%]">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm">{p.icon}</span>
                              <h4 className="text-xs sm:text-sm font-extrabold text-white">{p.name}</h4>
                            </div>
                            <p className="text-[11px] font-semibold text-gray-400">
                              요청요금 단가: <strong className="text-emerald-400 font-mono text-xs">{p.price.toLocaleString()}</strong>원 (VAT {p.vat.toLocaleString()}원)
                            </p>
                            {p.badge && (
                              <span className="inline-block bg-blue-950/40 text-blue-400 border border-blue-900/50 text-[9px] px-1.5 py-0.5 rounded uppercase font-bold">
                                {p.badge}
                              </span>
                            )}
                            <div className="text-[10px] text-gray-550 border-t border-gray-900 pt-1.5 space-y-0.5 line-clamp-2">
                              {p.features.map((f, i) => (
                                <p key={i} className="truncate">• {f}</p>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col gap-1 text-[10px] shrink-0">
                            <button
                              onClick={() => handleStartEditPlan(p)}
                              className="bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 px-2.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Edit className="w-3 h-3 text-blue-400" />
                              수정 (Update)
                            </button>
                            <button
                              onClick={() => handleDeletePlan(p.id)}
                              className="bg-red-950/30 hover:bg-red-900/10 border border-red-950 text-red-400 px-2.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              삭제 (Delete)
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* CORE INTEGRATED INNOPAY GLOABL MODAL CONTAINER */}
      <InnopayModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paymentRequest={activePaymentRequest}
        onPaymentComplete={handlePaymentComplete}
      />

    </div>
  );
}
