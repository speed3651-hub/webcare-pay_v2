import React, { useState } from "react";
import { PaymentRequest } from "../types";
import { Copy, Check, Code, ExternalLink, Link as LinkIcon, Sparkles } from "lucide-react";

interface CodeGeneratorProps {
  paymentRequest: PaymentRequest;
  appUrl: string;
}

export default function CodeGenerator({ paymentRequest, appUrl }: CodeGeneratorProps) {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const cleanAppUrl = appUrl || window.location.origin;

  // 1. Direct Web Link
  const directLinkUrl = `${cleanAppUrl}/checkout?mid=${encodeURIComponent(
    paymentRequest.mid
  )}&goodsName=${encodeURIComponent(paymentRequest.goodsName)}&amt=${
    paymentRequest.amt
  }&taxFreeAmt=${paymentRequest.taxFreeAmt}&buyerName=${encodeURIComponent(
    paymentRequest.buyerName
  )}&buyerTel=${encodeURIComponent(paymentRequest.buyerTel)}&buyerEmail=${encodeURIComponent(
    paymentRequest.buyerEmail
  )}&payMethod=${paymentRequest.payMethod}`;

  // 2. Embedded JS JS Tag
  const scriptTagCode = `<!-- 1. 이노페이 결제 연동 스크립트 추가 (헤더 혹은 바디 하단에 삽입) -->
<script src="${cleanAppUrl}/js/innopay-easy-helper.js"></script>

<!-- 2. 결제를 트리거하고 모달을 띄우는 심플 태그 링크 -->
<button 
  class="pay-trigger-btn"
  style="background: #1e5dd2; color: #fff; border: 0; padding: 12px 24px; border-radius: 8px; font-weight: bold; cursor: pointer;"
  onclick="InnopayEasy.goPay({
    mid: '${paymentRequest.mid}',
    goodsName: '${paymentRequest.goodsName}',
    amt: ${paymentRequest.amt},
    buyerName: '${paymentRequest.buyerName}',
    buyerTel: '${paymentRequest.buyerTel}',
    buyerEmail: '${paymentRequest.buyerEmail}',
    payMethod: '${paymentRequest.payMethod}'
  })"
>
  ${paymentRequest.goodsName} 바로 결제하기
</button>`;

  // 3. Thymeleaf/JSP backend link (Korean companies love MVC tags)
  const thymeleafCode = `<a 
  th:href="@{${cleanAppUrl}/checkout(plan='custom', price=${paymentRequest.amt}, name='${paymentRequest.goodsName}')}" 
  class="btn_blue btn"
>
  바로 결제하기
</a>`;

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  return (
    <div className="bg-[#13131a] rounded-2xl border border-gray-800/80 p-6 shadow-xl" id="code-generator-card">
      <div className="flex items-center gap-2.5 mb-5">
        <div className="bg-indigo-950/50 text-indigo-400 p-2.5 rounded-xl border border-indigo-900/60">
          <Code className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-white uppercase tracking-tight">연동 코드 & 단축 태그 생성기</h4>
          <p className="text-xs text-gray-400 mt-0.5">서비스 페이지의 어디에든 붙여서 즉시 이노페이 결제를 띄우세요.</p>
        </div>
      </div>

      <div className="space-y-6">
        
        {/* URL LINK GENERATED */}
        <div className="bg-gray-950/60 rounded-xl p-4 border border-gray-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-300 flex items-center gap-1.5 font-sans">
              <LinkIcon className="w-3.5 h-3.5 text-blue-400" />
              1. 링크형 아웃링크 URL (SMS, 이메일, 알림톡용)
            </span>
            <button
              onClick={() => copyToClipboard(directLinkUrl, "url")}
              className="text-xs text-gray-400 hover:text-white flex items-center gap-1 transition"
            >
              {copiedType === "url" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-medium">복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>복사</span>
                </>
              )}
            </button>
          </div>
          <div className="bg-[#12141c] rounded-lg p-2.5 border border-gray-900 overflow-hidden">
            <p className="text-[11px] text-blue-400 font-mono break-all line-clamp-2 select-all leading-normal">
              {directLinkUrl}
            </p>
          </div>
          <p className="text-[10px] text-gray-500 mt-1">
            이 직링 전송 시 클릭 즉시 이노페이 결제 모달이 탑재된 심플 랜딩 결제창으로 이동하여 결제가 시작됩니다.
          </p>
        </div>

        {/* EMBED CODE GENERATED */}
        <div className="bg-gray-950/60 rounded-xl p-4 border border-gray-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              2. HTML 임베디드 온클릭 코드 (자사 홈페이지 버튼용)
            </span>
            <button
              onClick={() => copyToClipboard(scriptTagCode, "embed")}
              className="text-xs text-gray-400 hover:text-white flex items-center gap-1 transition"
            >
              {copiedType === "embed" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-medium">복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>복사</span>
                </>
              )}
            </button>
          </div>
          <div className="bg-[#12141c] rounded-lg p-3 border border-gray-900 overflow-x-auto">
            <pre className="text-[10.5px] text-indigo-300 font-mono whitespace-pre leading-relaxed select-all">
              {scriptTagCode}
            </pre>
          </div>
          <p className="text-[10px] text-gray-500 mt-1.5">
            회사 웹사이트의 어떤 HTML 컴포넌트에든 상기 SDK 및 `onclick` 리액션 코드를 작성하면, 페이지 새로고침 없이 Innopay 모달이 생성됩니다.
          </p>
        </div>

        {/* JSP/THYMELEAF SYSTEM TAGS */}
        <div className="bg-gray-950/60 rounded-xl p-4 border border-gray-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
              <Code className="w-3.5 h-3.5 text-brand" />
              3. Thymeleaf 템플릿 엔진 태그 (Thymeleaf / JSP 용)
            </span>
            <button
              onClick={() => copyToClipboard(thymeleafCode, "thymeleaf")}
              className="text-xs text-gray-400 hover:text-white flex items-center gap-1 transition"
            >
              {copiedType === "thymeleaf" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-medium">복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>복사</span>
                </>
              )}
            </button>
          </div>
          <div className="bg-[#12141c] rounded-lg p-2.5 border border-gray-900 overflow-x-auto">
            <pre className="text-[10.5px] text-emerald-400 font-mono select-all">
              {thymeleafCode}
            </pre>
          </div>
          <p className="text-[10px] text-gray-500 mt-1">
            스프링 MVC 백엔드를 사용하는 환경에서 페이지에 동적으로 상품 정보를 할당하여 결제시킬 때 유용합니다.
          </p>
        </div>

      </div>
    </div>
  );
}
