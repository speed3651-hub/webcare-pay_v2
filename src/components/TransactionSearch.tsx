import React, { useState } from "react";
import { TransactionRecord } from "../types";
import { Search, Calendar, Hash, FileJson, AlertCircle, Sparkles, Check, Database } from "lucide-react";

interface TransactionSearchProps {
  transactions: TransactionRecord[];
}

export default function TransactionSearch({ transactions }: TransactionSearchProps) {
  const [activeTab, setActiveTab] = useState<"TID" | "MOID" | "DATE">("TID");
  
  // Input fields matching user forms
  const [mid, setMid] = useState("testpay01m");
  const [merchantKey, setMerchantKey] = useState("Ma29gyAFhvv/+e4/AHpV6pISQIvSKziLIbrNoXPbRS5nfTx2DOs8OJve+NzwyoaQ8p9Uy1AN4S1I0Um5v7oNUg==");
  const [searchTid, setSearchTid] = useState("testpay01m01082502061700416194");
  const [searchMoid, setSearchMoid] = useState("ZOEfKJh75yv5aB8Sv2AGJ94rn-QaoY0JoIRmllPY");
  const [startDate, setStartDate] = useState("20260607");

  const [queryResult, setQueryResult] = useState<any | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Default seeded transactions matching user attachments
  const seededTransactions: TransactionRecord[] = [
    {
      success: true,
      timestamp: "2025-02-06 17:01:23",
      data: {
        mid: "testpay01m",
        tid: "testpay01m01082502061700416194",
        moid: "ZOEfKJh75yv5aB8Sv2AGJ94rn-QaoY0JoIRmllPY",
        aid: "testpay01a",
        gid: "GID000001g",
        payMethod: "CARD",
        amt: 1000,
        taxFreeAmt: 10,
        status: 0,
        authNum: "65709935",
        approvedAt: "2025-02-06 17:01:23",
        receiptUrl: "https://pg.innopay.co.kr/pay/issue/CardIssue.jsp?TID=testpay01m01082502061700416194",
        card: {
          acquCardCode: "01",
          acquCardName: "비씨",
          cardQuota: "00",
          cardNum: "12345678****1234",
          fnCd: "01",
          fnName: "비씨",
          currency: "KRW"
        },
        goods: {
          name: "테스트상품",
          cnt: 1
        },
        buyer: {
          name: "투페이",
          tel: "01012341234",
          email: "test@test.com"
        }
      }
    },
    {
      success: true,
      timestamp: "2026-06-07 10:15:20",
      data: {
        mid: "testpay01m",
        tid: "testpay01m01082503111028449186",
        moid: "D3eU1USFF8h_1QpZZwOOZVRPoKe_kAfwG_W9qgxP",
        aid: "testpay01a",
        gid: "GID000002g",
        payMethod: "CARD",
        amt: 59000,
        taxFreeAmt: 0,
        status: 0,
        authNum: "45091234",
        approvedAt: "2026-06-07 10:15:20",
        receiptUrl: "https://pg.innopay.co.kr/pay/issue/CardIssue.jsp?TID=testpay01m01082503111028449186",
        card: {
          acquCardCode: "02",
          acquCardName: "현대",
          cardQuota: "00",
          cardNum: "46112345****9901",
          fnCd: "02",
          fnName: "현대카드",
          currency: "KRW"
        },
        goods: {
          name: "WebCare Pro - Pro 플랜",
          cnt: 1
        },
        buyer: {
          name: "홍길동",
          tel: "01012345678",
          email: "buyer@email.com"
        }
      }
    }
  ];

  const handleSearch = () => {
    setQueryResult(null);
    setSearchError(null);

    // Combine current state transactions with static seed
    const allRecords = [...transactions, ...seededTransactions];

    // Simulate merchantKey validation
    if (!merchantKey.trim()) {
      setSearchError("가맹점 비밀 서명인 Merchant-Key를 입력해 주십시오.");
      return;
    }

    if (activeTab === "TID") {
      const found = allRecords.find(
        (t) => t.data.tid.trim() === searchTid.trim() && t.data.mid === mid
      );
      if (found) {
        setQueryResult({
          success: found.success,
          data: found.data
        });
      } else {
        setSearchError("해당 TID와 일치하는 이노페이 결제 기록을 전산망에서 찾을 수 없습니다.");
      }
    } else if (activeTab === "MOID") {
      const found = allRecords.find(
        (t) => t.data.moid.trim() === searchMoid.trim() && t.data.mid === mid
      );
      if (found) {
        setQueryResult({
          success: found.success,
          data: found.data
        });
      } else {
        setSearchError("해당 주문번호(MOID) 일치하는 이노페이 결제 기록을 찾을 수 없습니다.");
      }
    } else if (activeTab === "DATE") {
      // Find list of matches for date (simulate startDate sweep)
      const foundList = allRecords.filter(
        (t) => t.data.mid === mid && t.timestamp.replace(/-/g, "").startsWith(startDate)
      );

      if (foundList.length > 0) {
        setQueryResult({
          success: true,
          count: foundList.length,
          startDate: startDate,
          transactions: foundList.map((f) => f.data)
        });
      } else {
        setSearchError("해당 날짜 및 가맹점 ID로 유입된 승인 내역이 존재하지 않습니다.");
      }
    }
  };

  return (
    <div className="bg-[#13131a] rounded-2xl border border-gray-800/80 p-6 shadow-xl" id="transaction-search-card">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-950/50 text-emerald-400 p-2.5 rounded-xl border border-emerald-900/60">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-tight">이노페이 통합 거래조회 조회기</h4>
            <p className="text-xs text-gray-400 mt-0.5">가맹점 백엔드 전산망을 모사하여 승인 내역을 검증합니다.</p>
          </div>
        </div>
        <span className="text-[10px] font-bold bg-emerald-900/30 text-emerald-400 border border-emerald-800/50 px-2 py-0.5 rounded-full">
          Sandbox API 연동중
        </span>
      </div>

      {/* Tabs matching user samples */}
      <div className="flex border-b border-gray-800/80 mb-5 p-1 bg-[#1a1c24] rounded-lg">
        <button
          onClick={() => { setActiveTab("TID"); setQueryResult(null); setSearchError(null); }}
          className={`flex-1 py-2 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${
            activeTab === "TID" ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:text-white"
          }`}
        >
          <Hash className="w-3.5 h-3.5" />
          TID 조회
        </button>
        <button
          onClick={() => { setActiveTab("MOID"); setQueryResult(null); setSearchError(null); }}
          className={`flex-1 py-2 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${
            activeTab === "MOID" ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:text-white"
          }`}
        >
          <FileJson className="w-3.5 h-3.5" />
          MOID 조회
        </button>
        <button
          onClick={() => { setActiveTab("DATE"); setQueryResult(null); setSearchError(null); }}
          className={`flex-1 py-2 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${
            activeTab === "DATE" ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:text-white"
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          날짜별 검색
        </button>
      </div>

      {/* Credentials Area (Standard Across Forms) */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-[10.5px] uppercase font-bold text-gray-500 mb-1">상점 ID (MID)</label>
          <input
            type="text"
            value={mid}
            onChange={(e) => setMid(e.target.value)}
            placeholder="testpay01m"
            className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-blue-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-[10.5px] uppercase font-bold text-gray-500 mb-1">Merchant Key</label>
          <input
            type="password"
            value={merchantKey}
            onChange={(e) => setMerchantKey(e.target.value)}
            placeholder="서명용 보안 API키"
            className="w-full bg-[#1c1c28] border border-gray-800/80 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-blue-500 outline-none"
          />
        </div>
      </div>

      {/* Dynamic Target Input Forms */}
      <div className="space-y-4 mb-5">
        {activeTab === "TID" && (
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-[10.5px] uppercase font-bold text-gray-500">거래 일련번호 (TID)</label>
              <button 
                onClick={() => setSearchTid("testpay01m01082502061700416194")}
                className="text-[9.5px] text-blue-400 hover:underline font-mono"
              >
                테스트용 샘플 TID 채우기
              </button>
            </div>
            <input
              type="text"
              value={searchTid}
              onChange={(e) => setSearchTid(e.target.value)}
              placeholder="예: testpay01m0108250206"
              className="w-full bg-gray-950/60 border border-gray-800/80 focus:border-blue-500 rounded-lg px-3.5 py-2.5 text-xs text-blue-400 font-mono outline-none"
            />
          </div>
        )}

        {activeTab === "MOID" && (
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-[10.5px] uppercase font-bold text-gray-500">주문번호 (MOID)</label>
              <button 
                onClick={() => setSearchMoid("ZOEfKJh75yv5aB8Sv2AGJ94rn-QaoY0JoIRmllPY")}
                className="text-[9.5px] text-blue-400 hover:underline font-mono"
              >
                테스트용 샘플 MOID 채우기
              </button>
            </div>
            <input
              type="text"
              value={searchMoid}
              onChange={(e) => setSearchMoid(e.target.value)}
              placeholder="예: ZOEfKJh75yv5aB8Sv2AGJ94rn"
              className="w-full bg-gray-950/60 border border-gray-800/80 focus:border-blue-500 rounded-lg px-3.5 py-2.5 text-xs text-blue-400 font-mono outline-none"
            />
          </div>
        )}

        {activeTab === "DATE" && (
          <div>
            <label className="block text-[10.5px] uppercase font-bold text-gray-500 mb-1">조회 시작일자 (YYYYMMDD)</label>
            <input
              type="text"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="예: 20260607"
              className="w-full bg-gray-950/60 border border-gray-800/80 focus:border-blue-500 rounded-lg px-3.5 py-2.5 text-xs text-blue-400 font-mono outline-none"
            />
          </div>
        )}

        <button
          onClick={handleSearch}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2.5 rounded-lg transition flex items-center justify-center gap-1.5 shadow"
        >
          <Search className="w-3.5 h-3.5" />
          가맹점 결제 데이터 조회
        </button>
      </div>

      {/* SEARCH OUTPUT PANEL (Mimicking MetroUI styling shown in the samples) */}
      {queryResult && (
        <div className="bg-[#1a1c24] border border-gray-800/80 rounded-xl overflow-hidden animate-fade-in" id="query-result-panel">
          <div className="bg-[#12141c] px-4 py-2 border-b border-gray-850 flex items-center justify-between text-xs text-emerald-400 font-bold">
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              IN_PAY_OK (조회 성공)
            </span>
            <span className="text-[10px] text-gray-500 font-mono">Status 200 OK</span>
          </div>
          <div className="p-4 bg-[#0a0a0f] overflow-x-auto max-h-[220px]">
            <pre className="text-[10px] text-gray-400 font-mono whitespace-pre select-all leading-normal">
              {JSON.stringify(queryResult, null, 2)}
            </pre>
          </div>
          <div className="px-4 py-2 bg-gray-900/40 text-[9px] text-gray-500 flex justify-between">
            <span>Server: API.INNOPAY.CO.KR</span>
            <span>REST API Endpoint V1.0</span>
          </div>
        </div>
      )}

      {searchError && (
        <div className="bg-red-950/20 border border-red-900/35 rounded-xl p-4 flex gap-3 text-xs text-red-300 animate-fade-in" id="query-error-panel">
          <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-red-400">데이터 조회 에러</span>
            <p className="mt-1 leading-relaxed text-gray-400">{searchError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
