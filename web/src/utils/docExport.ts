import { ProcurementCheckResult, ValuationResult, VendorQuote } from '../types';
import { formatTwd } from '../engine/labEngine';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates a Word-compatible (.doc HTML) Procurement List Draft (P4 / FR-12)
 */
export function downloadProcurementDoc(
  itemQuery: string,
  quantity: number,
  selectedQuote: VendorQuote,
  allQuotes: VendorQuote[],
  check: ProcurementCheckResult,
  requester: string
) {
  const today = '2026-12-02';
  const rows = allQuotes
    .map(
      (q, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${q.vendor}（${q.source}）</td>
        <td>${q.title}<br/><small>${q.normalized_spec}</small></td>
        <td style="text-align:right">${formatTwd(q.unit_price)}</td>
        <td style="text-align:right">${formatTwd(q.tco_3yr)}</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><title>LabSteward 採購申請清單草稿</title>
<style>
  body { font-family: "Microsoft JhengHei", sans-serif; line-height: 1.6; color: #1f2937; }
  h1 { font-size: 18pt; border-bottom: 2px solid #0f4c5c; padding-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; font-size: 10.5pt; }
  th { background-color: #f1f5f9; text-align: left; }
  .box { background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px 14px; margin: 12px 0; }
</style></head>
<body>
  <h1>實驗室設備採購申請清單（草稿）</h1>
  <p><strong>產出系統：</strong>LabSteward AI Agent（模組 P4 / FR-12）｜<strong>日期：</strong>${today}｜<strong>申請人：</strong>${requester}</p>
  <div class="box">
    <p><strong>請購品項：</strong>${itemQuery}（數量：${quantity}）</p>
    <p><strong>選定報價廠商：</strong>${selectedQuote.vendor} — 單價 ${formatTwd(selectedQuote.unit_price)}（總額 ${formatTwd(check.totalAmount)}）</p>
    <p><strong>法規門檻判定：</strong>${check.tierLabel}｜<strong>財物屬性：</strong>${check.isAssetOrConsumable}</p>
    ${check.splitOrderWarning ? `<p style="color:#b45309"><strong>防拆單檢核提醒：</strong>${check.splitOrderWarning}</p>` : ''}
  </div>
  <h2>比價與總持有成本（TCO）分析</h2>
  <table>
    <thead><tr><th>#</th><th>供應商 / 來源</th><th>品名與正規化規格</th><th>單價</th><th>3 年 TCO</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <h2>法規引用與人工核准欄</h2>
  <ul>${check.citations.map((c) => `<li>${c}</li>`).join('')}</ul>
  <p style="margin-top:24px">指導教授（PI）核章：______________________　　日期：____ 年 ____ 月 ____ 日</p>
</body></html>`;

  triggerDownload(`LabSteward_採購清單草稿_${today}.doc`, html, 'application/msword;charset=utf-8');
}

/**
 * Generates a Word-compatible (.doc HTML) Disposal Application Draft (M4 / FR-04)
 */
export function downloadDisposalDoc(val: ValuationResult, requester: string) {
  const today = '2026-12-02';
  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><title>LabSteward 財產報廢申請草稿</title>
<style>
  body { font-family: "Microsoft JhengHei", sans-serif; line-height: 1.6; color: #1f2937; }
  h1 { font-size: 18pt; border-bottom: 2px solid #7f1d1d; padding-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; font-size: 10.5pt; }
  th { background-color: #f1f5f9; width: 28%; text-align: left; }
</style></head>
<body>
  <h1>實驗室財產報廢申請書（草稿）</h1>
  <p><strong>產出系統：</strong>LabSteward AI Agent（模組 M3/M4）｜<strong>日期：</strong>${today}｜<strong>承辦人：</strong>${requester}</p>
  <table>
    <tr><th>財產編號 / 品名</th><td>${val.asset.asset_id} — ${val.asset.name}</td></tr>
    <tr><th>規格型號</th><td>${val.asset.spec}</td></tr>
    <tr><th>財物分類代碼</th><td>${val.asset.category_code}（${val.categoryName}，最低使用年限 ${val.minLifeYears} 年）</td></tr>
    <tr><th>購置日期 / 已使用年數</th><td>${val.asset.purchase_date}（已使用 ${val.ageYears} 年）</td></tr>
    <tr><th>原購置單價 / 帳面殘值</th><td>${formatTwd(val.asset.unit_price)} / ${formatTwd(val.bookValue)}</td></tr>
    <tr><th>二手市場估價區間</th><td>${formatTwd(val.marketRange.low)} ～ ${formatTwd(val.marketRange.high)}（中位數 ${formatTwd(val.marketRange.median)}）</td></tr>
    <tr><th>系統評估建議</th><td>${val.recommendation} — ${val.recommendationReason}</td></tr>
  </table>
  <h2>法規檢核與來源引用</h2>
  <ul>${val.citations.map((c) => `<li>${c}</li>`).join('')}</ul>
  <p style="margin-top:24px">財產管理人簽章：__________________　　指導教授（PI）核准：__________________</p>
</body></html>`;

  triggerDownload(`LabSteward_報廢申請草稿_${val.asset.asset_id}.doc`, html, 'application/msword;charset=utf-8');
}
