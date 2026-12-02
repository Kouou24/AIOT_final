import React, { useMemo, useState } from 'react';
import { FileUp, Plus, Search, Wrench } from 'lucide-react';
import { STD_CLASS_TABLE } from '../data/seedData';
import { canPerformAction, formatTwd, getCategoryInfo } from '../engine/labEngine';
import { Asset, LendingRecord, UserRole } from '../types';

interface InventoryViewProps {
  role: UserRole;
  assets: Asset[];
  lendings: LendingRecord[];
  onBorrowAsset: (asset: Asset, borrower: string, endTs: string) => void;
  onReturnAsset: (lendId: string) => void;
  onImportAsset: (newAsset: Omit<Asset, 'asset_id'>) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  role,
  assets,
  lendings,
  onBorrowAsset,
  onReturnAsset,
  onImportAsset,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'IN_STOCK' | 'IDLE' | 'LENT' | 'REPAIR'>('ALL');
  const [borrowTarget, setBorrowTarget] = useState<Asset | null>(null);
  const [borrowerId, setBorrowerId] = useState('USER005');
  const [returnDate, setReturnDate] = useState('2026-12-30');

  const [showImport, setShowImport] = useState(false);
  const [importName, setImportName] = useState('頻譜分析儀');
  const [importSpec, setImportSpec] = useState('Keysight N9320B 3GHz');
  const [importCat, setImportCat] = useState('41103');
  const [importPrice, setImportPrice] = useState(86000);
  const [importLoc, setImportLoc] = useState('Lab1');

  const canImport = canPerformAction(role, 'import');

  const stats = useMemo(() => {
    const active = assets.filter((a) => a.status !== 'DISPOSED');
    const inStock = active.filter((a) => a.status === 'IN_STOCK' && a.working === 1).length;
    const lent = active.filter((a) => a.status === 'LENT').length;
    const idle = active.filter(
      (a) => a.status === 'IN_STOCK' && a.working === 1 && a.utilization_30d !== null && a.utilization_30d < 0.2
    ).length;
    const repair = active.filter((a) => a.working === 0 || a.status === 'REPAIR').length;
    return { total: active.length, inStock, lent, idle, repair };
  }, [assets]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return assets.filter((a) => {
      if (a.status === 'DISPOSED') return false;
      if (filter === 'IN_STOCK' && !(a.status === 'IN_STOCK' && a.working === 1)) return false;
      if (
        filter === 'IDLE' &&
        !(a.status === 'IN_STOCK' && a.working === 1 && a.utilization_30d !== null && a.utilization_30d < 0.2)
      )
        return false;
      if (filter === 'LENT' && a.status !== 'LENT') return false;
      if (filter === 'REPAIR' && !(a.working === 0 || a.status === 'REPAIR')) return false;

      if (!q) return true;
      return `${a.asset_id} ${a.name} ${a.spec} ${a.location} ${a.custodian}`.toLowerCase().includes(q);
    });
  }, [assets, filter, search]);

  const handleConfirmBorrow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrowTarget) return;
    onBorrowAsset(borrowTarget, borrowerId, returnDate);
    setBorrowTarget(null);
  };

  const handleConfirmImport = (e: React.FormEvent) => {
    e.preventDefault();
    onImportAsset({
      name: importName,
      spec: importSpec,
      category_code: importCat,
      unit_price: Number(importPrice),
      purchase_date: '2026-12-02',
      status: 'IN_STOCK',
      custodian: 'USER001',
      location: importLoc,
      working: 1,
      utilization_30d: 0.0,
      notes: 'M1 OCR 匯入建檔',
    });
    setShowImport(false);
  };

  return (
    <div className="animate-in">
      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">列管財產總數</div>
          <div className="kpi-value">{stats.total}</div>
          <div className="kpi-meta">來自 sample_assets.csv</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">在庫可用（IN_STOCK）</div>
          <div className="kpi-value" style={{ color: 'var(--status-ok)' }}>{stats.inStock}</div>
          <div className="kpi-meta">借出中 {stats.lent} 件</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">閒置低使用率（&lt; 20%）</div>
          <div className="kpi-value" style={{ color: 'var(--status-warn)' }}>{stats.idle}</div>
          <div className="kpi-meta">可優先共享／移撥</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">故障／送修中</div>
          <div className="kpi-value" style={{ color: 'var(--status-alert)' }}>{stats.repair}</div>
          <div className="kpi-meta">待評估維修或報廢</div>
        </div>
      </div>

      {/* Toolbar */}
      <div
        className="card"
        style={{
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 320px' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-muted)',
              }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: '32px' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋編號、品名、規格、地點..."
            />
          </div>
          {(['ALL', 'IN_STOCK', 'IDLE', 'LENT', 'REPAIR'] as const).map((f) => (
            <button
              key={f}
              type="button"
              className={`btn btn-sm ${filter === f ? 'btn-primary' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'ALL'
                ? '全部'
                : f === 'IN_STOCK'
                  ? '在庫可用'
                  : f === 'IDLE'
                    ? '閒置 (<20%)'
                    : f === 'LENT'
                      ? '借出中'
                      : '故障／送修'}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!canImport}
          title={!canImport ? '依 RBAC 權限，僅「財產管理人」可執行 M1 財產導入' : ''}
          onClick={() => setShowImport((v) => !v)}
        >
          <FileUp size={14} />
          M1 財產導入（OCR 草稿）
        </button>
      </div>

      {/* M1 Import Drawer */}
      {showImport && (
        <form
          onSubmit={handleConfirmImport}
          className="card animate-in"
          style={{ marginBottom: '16px', borderColor: 'var(--accent)' }}
        >
          <div className="card-header">
            <div>
              <h3 className="card-title">M1 發票／報價單 OCR 欄位抽取與建檔草稿</h3>
              <p className="card-subtitle">模擬從發票 PDF 抽取欄位，並自動對應 std_class_table.csv 最低使用年限</p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setImportName('NVIDIA RTX 5090 算力節點');
                setImportSpec('RTX 5090 32GB / 128GB DDR5 / 4TB NVMe');
                setImportCat('31103');
                setImportPrice(148000);
                setImportLoc('R103');
              }}
            >
              載入發票範例 Preset
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '10px' }}>
            <div>
              <label className="field-label">品名</label>
              <input className="input" value={importName} onChange={(e) => setImportName(e.target.value)} required />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label className="field-label">規格型號</label>
              <input className="input" value={importSpec} onChange={(e) => setImportSpec(e.target.value)} required />
            </div>
            <div>
              <label className="field-label">財物分類代碼</label>
              <select className="select" value={importCat} onChange={(e) => setImportCat(e.target.value)}>
                {STD_CLASS_TABLE.map((c) => (
                  <option key={c.category_code} value={c.category_code}>
                    {c.category_code} {c.name_zh} ({c.min_life_years}年)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">購置單價 (NT$)</label>
              <input
                type="number"
                className="input mono"
                value={importPrice}
                onChange={(e) => setImportPrice(Number(e.target.value))}
                required
              />
            </div>
          </div>
          <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="btn" onClick={() => setShowImport(false)}>
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              <Plus size={14} />
              確認建檔並寫入 Audit Log
            </button>
          </div>
        </form>
      )}

      {/* Borrow Modal */}
      {borrowTarget && (
        <form
          onSubmit={handleConfirmBorrow}
          className="card animate-in"
          style={{ marginBottom: '16px', borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}
        >
          <div className="card-header">
            <div>
              <h3 className="card-title">
                M2 建立借用單：{borrowTarget.asset_id} {borrowTarget.name}
              </h3>
              <p className="card-subtitle">時段衝突檢查通過（目前無未歸還借用紀錄）</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
            <div>
              <label className="field-label">借用人代碼（去識別化）</label>
              <input className="input mono" value={borrowerId} onChange={(e) => setBorrowerId(e.target.value)} required />
            </div>
            <div>
              <label className="field-label">預計歸還日期</label>
              <input type="date" className="input mono" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} required />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              <button type="submit" className="btn btn-primary">確認借出</button>
              <button type="button" className="btn" onClick={() => setBorrowTarget(null)}>取消</button>
            </div>
          </div>
        </form>
      )}

      {/* Assets Table */}
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>財產編號</th>
              <th>品名與規格</th>
              <th>分類 / 年限</th>
              <th>購置單價</th>
              <th>購置日期</th>
              <th>地點 / 保管人</th>
              <th>30日使用率</th>
              <th>狀態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => {
              const cat = getCategoryInfo(a.category_code);
              const activeLend = lendings.find((l) => l.asset_id === a.asset_id && !l.returned_ts);
              const isIdle = a.status === 'IN_STOCK' && a.working === 1 && a.utilization_30d !== null && a.utilization_30d < 0.2;

              return (
                <tr key={a.asset_id}>
                  <td className="mono" style={{ fontWeight: 600 }}>{a.asset_id}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{a.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>{a.spec}</div>
                    {a.notes && (
                      <div style={{ fontSize: '11px', color: 'var(--ink-muted)', marginTop: 2 }}>{a.notes}</div>
                    )}
                  </td>
                  <td>
                    <span className="mono" style={{ fontSize: '12px' }}>{a.category_code}</span>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
                      {cat.name_zh}（{cat.min_life_years}年）
                    </div>
                  </td>
                  <td className="mono">{formatTwd(a.unit_price)}</td>
                  <td className="mono">{a.purchase_date}</td>
                  <td>
                    <div>{a.location}</div>
                    <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>{a.custodian}</div>
                  </td>
                  <td>
                    {a.utilization_30d !== null ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '56px',
                            height: '6px',
                            borderRadius: '999px',
                            background: 'var(--bg-subtle)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.round(a.utilization_30d * 100)}%`,
                              height: '100%',
                              background: isIdle ? 'var(--status-warn)' : 'var(--status-ok)',
                            }}
                          />
                        </div>
                        <span className="mono" style={{ fontSize: '12px' }}>
                          {Math.round(a.utilization_30d * 100)}%
                        </span>
                      </div>
                    ) : (
                      <span className="mono" style={{ color: 'var(--ink-muted)' }}>—</span>
                    )}
                  </td>
                  <td>
                    {a.status === 'IN_STOCK' && a.working === 1 && (
                      <span className={`badge ${isIdle ? 'badge-warn' : 'badge-ok'}`}>
                        {isIdle ? '在庫（閒置）' : '在庫可用'}
                      </span>
                    )}
                    {a.status === 'LENT' && <span className="badge badge-info">借出中</span>}
                    {a.status === 'PENDING_DISPOSAL' && <span className="badge badge-alert">待核准報廢</span>}
                    {(a.status === 'REPAIR' || (a.working === 0 && a.status === 'IN_STOCK')) && (
                      <span className="badge badge-alert">
                        <Wrench size={11} />
                        {a.status === 'REPAIR' ? '送修中' : '故障'}
                      </span>
                    )}
                  </td>
                  <td>
                    {a.status === 'IN_STOCK' && a.working === 1 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => setBorrowTarget(a)}
                      >
                        借用
                      </button>
                    )}
                    {a.status === 'LENT' && activeLend && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onReturnAsset(activeLend.lend_id)}
                      >
                        歸還
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
