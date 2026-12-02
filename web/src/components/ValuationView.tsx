import React, { useMemo, useState } from 'react';
import { AlertCircle, Download, Scale, ShieldCheck } from 'lucide-react';
import {
  canPerformAction,
  computeDualTrackValuation,
  formatTwd,
} from '../engine/labEngine';
import { Asset, UserRole } from '../types';
import { downloadDisposalDoc } from '../utils/docExport';

interface ValuationViewProps {
  role: UserRole;
  assets: Asset[];
  onSubmitDisposalApproval: (asset: Asset) => void;
}

export const ValuationView: React.FC<ValuationViewProps> = ({
  role,
  assets,
  onSubmitDisposalApproval,
}) => {
  const activeAssets = useMemo(() => assets.filter((a) => a.status !== 'DISPOSED'), [assets]);
  const [selectedId, setSelectedId] = useState<string>(activeAssets[2]?.asset_id ?? activeAssets[0]?.asset_id ?? 'A001');

  const selectedAsset = useMemo(
    () => activeAssets.find((a) => a.asset_id === selectedId) ?? activeAssets[0],
    [activeAssets, selectedId]
  );

  const val = useMemo(() => computeDualTrackValuation(selectedAsset), [selectedAsset]);
  const canValue = canPerformAction(role, 'valuation');
  const canDispose = canPerformAction(role, 'disposal_draft');

  const maxBar = Math.max(selectedAsset.unit_price, val.marketRange.high, 1);

  return (
    <div
      className="animate-in"
      style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '16px', alignItems: 'start' }}
    >
      {/* Left Asset Selector */}
      <div className="card" style={{ padding: '12px' }}>
        <div style={{ padding: '4px 6px 10px', borderBottom: '1px solid var(--border-hairline)', marginBottom: 8 }}>
          <h3 className="card-title">選擇評估財產（M3 / M4）</h3>
          <p className="card-subtitle">點擊項目檢視雙軌殘值與報廢檢核</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {activeAssets.map((a) => {
            const active = a.asset_id === selectedAsset.asset_id;
            return (
              <button
                key={a.asset_id}
                type="button"
                onClick={() => setSelectedId(a.asset_id)}
                style={{
                  textAlign: 'left',
                  padding: '9px 10px',
                  borderRadius: 'var(--radius-md)',
                  border: active ? '1px solid var(--accent)' : '1px solid transparent',
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--ink-primary)' }}>
                    <span className="mono" style={{ marginRight: 6 }}>{a.asset_id}</span>
                    {a.name}
                  </div>
                  <div
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--ink-secondary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {a.spec}
                  </div>
                </div>
                {a.working === 0 && <span className="badge badge-alert">故障</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Analytical Panel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {!canValue && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--status-warn-bg)',
              border: '1px solid var(--status-warn-border)',
              fontSize: '13px',
            }}
          >
            <AlertCircle size={16} style={{ color: 'var(--status-warn)' }} />
            <span>
              目前角色為「實驗室成員」（唯讀檢視）；依 RBAC 規範，僅「財產管理人」可提出報廢申請草稿，「PI」可核准。
            </span>
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                {selectedAsset.asset_id} {selectedAsset.name} — 雙軌殘值分析
              </h3>
              <p className="card-subtitle">
                {selectedAsset.spec}｜分類 {selectedAsset.category_code}（{val.categoryName}）
              </p>
            </div>
            <span
              className={`badge ${
                val.recommendation === 'DISPOSE'
                  ? 'badge-alert'
                  : val.recommendation === 'TRANSFER'
                    ? 'badge-warn'
                    : val.recommendation === 'REPAIR'
                      ? 'badge-warn'
                      : 'badge-ok'
              }`}
            >
              建議：{val.recommendation}
            </span>
          </div>

          {/* 3-Metric Readout */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px', marginBottom: 16 }}>
            <div className="kpi-card" style={{ background: 'var(--bg-canvas)' }}>
              <div className="kpi-label">原購置單價（{selectedAsset.purchase_date}）</div>
              <div className="kpi-value mono">{formatTwd(selectedAsset.unit_price)}</div>
              <div className="kpi-meta">已使用 {val.ageYears} 年 / 最低 {val.minLifeYears} 年</div>
            </div>
            <div className="kpi-card" style={{ background: 'var(--bg-canvas)' }}>
              <div className="kpi-label">軌道一：帳面價值（直線折舊）</div>
              <div className="kpi-value mono">{formatTwd(val.bookValue)}</div>
              <div className="kpi-meta">確定性程式計算（NFR-01）</div>
            </div>
            <div className="kpi-card" style={{ background: 'var(--bg-canvas)' }}>
              <div className="kpi-label">軌道二：市場價值區間</div>
              <div className="kpi-value mono" style={{ color: 'var(--accent-ink)' }}>
                {formatTwd(val.marketRange.median)}
              </div>
              <div className="kpi-meta mono">
                {formatTwd(val.marketRange.low)} ～ {formatTwd(val.marketRange.high)}（信心 {val.marketRange.confidence}）
              </div>
            </div>
          </div>

          {/* Visual Comparison Bars */}
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-hairline)',
              background: 'var(--bg-canvas)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              marginBottom: '16px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Scale size={14} style={{ color: 'var(--accent)' }} />
              帳面價值 vs 二手市場價值比較
            </div>
            {[
              { label: '原購置價', value: selectedAsset.unit_price, color: 'var(--ink-muted)' },
              { label: '帳面價值', value: val.bookValue, color: 'var(--status-info)' },
              { label: '市場中位數', value: val.marketRange.median, color: 'var(--accent)' },
            ].map((row) => (
              <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '90px 1fr 110px', gap: '10px', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>{row.label}</span>
                <div style={{ height: '10px', background: 'var(--bg-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(4, Math.round((row.value / maxBar) * 100))}%`,
                      height: '100%',
                      background: row.color,
                      transition: 'width 240ms var(--ease-instrument)',
                    }}
                  />
                </div>
                <span className="mono" style={{ fontSize: '12px', textAlign: 'right', fontWeight: 600 }}>
                  {formatTwd(row.value)}
                </span>
              </div>
            ))}
          </div>

          {/* Recommendation & Citations */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-subtle)',
              fontSize: '13px',
              marginBottom: '14px',
            }}
          >
            <strong>系統決策建議：</strong>
            {val.recommendationReason}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div className="field-label">法規與資料引用</div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: 'var(--ink-secondary)' }}>
                {val.citations.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn"
                onClick={() => downloadDisposalDoc(val, role.toUpperCase())}
              >
                <Download size={14} />
                輸出報廢申請草稿 (.doc)
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={!canDispose || !val.canDisposeLegally || selectedAsset.status === 'PENDING_DISPOSAL'}
                title={
                  !canDispose
                    ? '僅「財產管理人」可提交報廢申請'
                    : !val.canDisposeLegally
                      ? '未達最低使用年限且設備正常，依法不得報廢'
                      : ''
                }
                onClick={() => onSubmitDisposalApproval(selectedAsset)}
              >
                <ShieldCheck size={14} />
                {selectedAsset.status === 'PENDING_DISPOSAL' ? '已送審待核准' : '送交 PI 核准報廢'}
              </button>
            </div>
          </div>
        </div>

        {/* Market Evidence Table */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">二手市場掛牌參考樣本（market_listings.csv）</h3>
              <p className="card-subtitle">註：掛牌價非實際成交價，系統已套用折價係數調整</p>
            </div>
            <span className="badge badge-neutral">符合類別 {val.marketRange.sampleCount} 筆</span>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>掛牌編號</th>
                  <th>參考規格</th>
                  <th>掛牌價</th>
                  <th>設備狀況</th>
                  <th>掛牌日期</th>
                </tr>
              </thead>
              <tbody>
                {val.marketRange.matchedListings.length > 0 ? (
                  val.marketRange.matchedListings.map((m) => (
                    <tr key={m.listing_id}>
                      <td className="mono">{m.listing_id}</td>
                      <td>{m.spec}</td>
                      <td className="mono">{formatTwd(m.ask_price)}</td>
                      <td><span className="badge badge-neutral">{m.condition}</span></td>
                      <td className="mono">{m.listed_at}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
                      此分類目前無二手掛牌樣本，系統以帳面殘值 ±15% 作為低信心估算區間。
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
