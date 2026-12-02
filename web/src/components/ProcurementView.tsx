import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Search, ShieldAlert } from 'lucide-react';
import {
  evaluateProcurementRules,
  findMatchingInventory,
  formatTwd,
  searchMarketQuotes,
} from '../engine/labEngine';
import { Asset, UserRole } from '../types';
import { downloadProcurementDoc } from '../utils/docExport';

interface ProcurementViewProps {
  role: UserRole;
  assets: Asset[];
  onBorrowAsset: (asset: Asset) => void;
  onSubmitProcurementApproval: (itemQuery: string, vendor: string, totalAmount: number) => void;
}

export const ProcurementView: React.FC<ProcurementViewProps> = ({
  role,
  assets,
  onBorrowAsset,
  onSubmitProcurementApproval,
}) => {
  const [query, setQuery] = useState('深度學習 GPU 工作站');
  const [quantity, setQuantity] = useState(1);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string>('');

  const matchingAssets = useMemo(() => findMatchingInventory(assets, query), [assets, query]);
  const quotes = useMemo(() => searchMarketQuotes(query), [query]);

  const selectedQuote = useMemo(() => {
    return quotes.find((q) => q.quote_id === selectedQuoteId) ?? [...quotes].sort((a, b) => a.tco_3yr - b.tco_3yr)[0];
  }, [quotes, selectedQuoteId]);

  const check = useMemo(
    () => evaluateProcurementRules(selectedQuote.unit_price, quantity, quotes.length),
    [selectedQuote.unit_price, quantity, quotes.length]
  );

  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* P1 Requirement Input */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">P1 採購需求與規格設定</h3>
            <p className="card-subtitle">輸入請購設備與數量，系統將強制執行「先查庫存 → 比價 → 門檻判定」</p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 120px auto', gap: '12px', alignItems: 'end' }}>
          <div>
            <label className="field-label">請購設備品名／用途</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
              />
              <input
                className="input"
                style={{ paddingLeft: 32 }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="例如：深度學習 GPU 工作站、筆記型電腦..."
              />
            </div>
          </div>
          <div>
            <label className="field-label">數量</label>
            <input
              type="number"
              min={1}
              max={50}
              className="input mono"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            />
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" className="btn btn-sm" onClick={() => setQuery('深度學習 GPU 工作站')}>
              GPU 工作站
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setQuery('筆記型電腦')}>
              筆記型電腦
            </button>
          </div>
        </div>
      </div>

      {/* P2 Mandatory Inventory Check */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">P2 強制庫存與閒置資源查核（先共享，再採購）</h3>
            <p className="card-subtitle">
              請購前必須確認實驗室現有設備是否可借用或內部移撥
            </p>
          </div>
          <span className={`badge ${matchingAssets.length > 0 ? 'badge-warn' : 'badge-ok'}`}>
            {matchingAssets.length > 0 ? `發現 ${matchingAssets.length} 筆相符在庫設備` : '無重複在庫設備'}
          </span>
        </div>

        {matchingAssets.length > 0 ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>財產編號</th>
                  <th>品名與規格</th>
                  <th>地點</th>
                  <th>近 30 日使用率</th>
                  <th>狀態</th>
                  <th>建議動作</th>
                </tr>
              </thead>
              <tbody>
                {matchingAssets.map((a) => (
                  <tr key={a.asset_id}>
                    <td className="mono" style={{ fontWeight: 600 }}>{a.asset_id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{a.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>{a.spec}</div>
                    </td>
                    <td>{a.location}</td>
                    <td className="mono">
                      {a.utilization_30d !== null ? `${Math.round(a.utilization_30d * 100)}%` : '—'}
                    </td>
                    <td>
                      <span className={`badge ${a.status === 'IN_STOCK' ? 'badge-warn' : 'badge-info'}`}>
                        {a.status === 'IN_STOCK' ? '在庫（可優先共享）' : a.status}
                      </span>
                    </td>
                    <td>
                      {a.status === 'IN_STOCK' && a.working === 1 ? (
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => onBorrowAsset(a)}>
                          改為借用此設備
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>不可直接借用</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
            實驗室清冊中無規格相近之閒置設備，可繼續執行 P3 上網比價與 P4 採購清單產出。
          </div>
        )}
      </div>

      {/* P3 & P4 Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.45fr 1fr', gap: '16px', alignItems: 'start' }}>
        {/* P3 Quotes */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">P3 電商／共同供應契約比價與實體去重</h3>
              <p className="card-subtitle">已取得 {quotes.length} 筆有效報價（規則要求至少 3 筆）</p>
            </div>
            <span className="badge badge-ok">報價數達標</span>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>選擇</th>
                  <th>供應商 / 來源</th>
                  <th>正規化規格</th>
                  <th>單價</th>
                  <th>3 年 TCO</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => {
                  const isSelected = q.quote_id === selectedQuote.quote_id;
                  return (
                    <tr
                      key={q.quote_id}
                      onClick={() => setSelectedQuoteId(q.quote_id)}
                      style={{ cursor: 'pointer', background: isSelected ? 'var(--accent-soft)' : undefined }}
                    >
                      <td>
                        <input
                          type="radio"
                          name="quote"
                          checked={isSelected}
                          onChange={() => setSelectedQuoteId(q.quote_id)}
                        />
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{q.vendor}</div>
                        <span className="badge badge-neutral" style={{ marginTop: 2 }}>{q.source}</span>
                      </td>
                      <td style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>{q.normalized_spec}</td>
                      <td className="mono">{formatTwd(q.unit_price)}</td>
                      <td className="mono" style={{ fontWeight: 600 }}>{formatTwd(q.tco_3yr)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* P4 Deterministic Rule Check */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">P4 採購法規門檻檢核（確定性規則）</h3>
              <p className="card-subtitle">依據 knowledge/rules.yaml 自動判定，不交由 LLM 猜測</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="kpi-label">預估採購總金額（{quantity} 台）</div>
              <div className="kpi-value mono" style={{ fontSize: '24px', color: 'var(--accent-ink)' }}>
                {formatTwd(check.totalAmount)}
              </div>
              <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <span className="badge badge-info">{check.tierLabel}</span>
                <span className="badge badge-neutral">屬性：{check.isAssetOrConsumable}</span>
              </div>
            </div>

            {check.splitOrderWarning && (
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--status-warn-bg)',
                  border: '1px solid var(--status-warn-border)',
                  fontSize: '12.5px',
                }}
              >
                <ShieldAlert size={16} style={{ color: 'var(--status-warn)', flexShrink: 0, marginTop: 2 }} />
                <span>{check.splitOrderWarning}</span>
              </div>
            )}

            {check.requiresPriceAnalysis && (
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--status-info-bg)',
                  border: '1px solid var(--status-info-border)',
                  fontSize: '12.5px',
                }}
              >
                <AlertTriangle size={16} style={{ color: 'var(--status-info)', flexShrink: 0, marginTop: 2 }} />
                <span>已超過小額採購門檻（NT$150,000），須檢附價格分析與{check.requiresAnnouncement ? '辦理公開招標公告' : '多方報價單'}。</span>
              </div>
            )}

            <div>
              <div className="field-label">法規引用來源</div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: 'var(--ink-secondary)' }}>
                {check.citations.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadProcurementDoc(query, quantity, selectedQuote, quotes, check, role.toUpperCase())
                }
              >
                <Download size={14} />
                輸出 Word 採購申請清單 (.doc)
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onSubmitProcurementApproval(query, selectedQuote.vendor, check.totalAmount)}
              >
                <CheckCircle2 size={14} />
                送交指導教授 (PI) 人工核准
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
