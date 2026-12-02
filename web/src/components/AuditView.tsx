import React, { useState } from 'react';
import { CheckCircle2, FileCheck2, ShieldAlert, XCircle } from 'lucide-react';
import { canPerformAction, formatTwd } from '../engine/labEngine';
import { ApprovalItem, AuditLogEntry, UserRole } from '../types';

interface AuditViewProps {
  role: UserRole;
  approvals: ApprovalItem[];
  auditLogs: AuditLogEntry[];
  onDecideApproval: (id: string, decision: 'APPROVED' | 'REJECTED', note: string) => void;
}

export const AuditView: React.FC<AuditViewProps> = ({
  role,
  approvals,
  auditLogs,
  onDecideApproval,
}) => {
  const canApprove = canPerformAction(role, 'approve');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [intentFilter, setIntentFilter] = useState<string>('ALL');

  const filteredLogs = auditLogs.filter((l) => intentFilter === 'ALL' || l.intent === intentFilter);

  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Human-in-the-Loop Approval Queue */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">人工核准佇列（FR-11 · 人在迴路 Guardrail）</h3>
            <p className="card-subtitle">
              所有具法律效力之動作（採購確認、報廢確認、帳務異動）必須由指導教授 (PI) 核准後方可生效
            </p>
          </div>
          {!canApprove && (
            <span className="badge badge-warn">
              <ShieldAlert size={12} />
              目前為 {role === 'member' ? '成員' : '管理人'}（需切換為 PI 方可核准）
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {approvals.map((item) => (
            <div
              key={item.id}
              style={{
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-md)',
                padding: '14px',
                background: item.status === 'PENDING' ? 'var(--bg-canvas)' : 'var(--bg-surface)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink-muted)' }}>
                      {item.id}
                    </span>
                    <strong style={{ fontSize: '14px' }}>{item.title}</strong>
                    {item.amountTwd !== undefined && (
                      <span className="badge badge-info mono">{formatTwd(item.amountTwd)}</span>
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--ink-secondary)', marginTop: 4 }}>
                    申請人：{item.requester}（{item.requesterRole}）｜送審時間：<span className="mono">{item.createdAt}</span>
                  </div>
                </div>
                <span
                  className={`badge ${
                    item.status === 'APPROVED'
                      ? 'badge-ok'
                      : item.status === 'REJECTED'
                        ? 'badge-alert'
                        : 'badge-warn'
                  }`}
                >
                  {item.status === 'PENDING' ? '待 PI 核准' : item.status === 'APPROVED' ? '已核准' : '已退回'}
                </span>
              </div>

              <p style={{ margin: '10px 0 8px', fontSize: '13px' }}>{item.summary}</p>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: 10 }}>
                {item.ruleChecks.map((rc) => (
                  <span key={rc} className="badge badge-neutral">
                    <FileCheck2 size={11} />
                    {rc}
                  </span>
                ))}
              </div>

              {item.status === 'PENDING' ? (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: 8 }}>
                  <input
                    className="input"
                    style={{ maxWidth: '340px' }}
                    placeholder="核准／退回意見（選填）..."
                    value={notes[item.id] ?? ''}
                    disabled={!canApprove}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-ok"
                    disabled={!canApprove}
                    onClick={() => onDecideApproval(item.id, 'APPROVED', notes[item.id] || '同意核准')}
                  >
                    <CheckCircle2 size={13} />
                    核准生效
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    disabled={!canApprove}
                    onClick={() => onDecideApproval(item.id, 'REJECTED', notes[item.id] || '退回補件')}
                  >
                    <XCircle size={13} />
                    退回
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                  審核結果：{item.reviewedBy} 於 <span className="mono">{item.reviewedAt}</span> 決定「{item.reviewNote}」
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Audit Log */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">不可竄改稽核紀錄（Audit Log · ⑧）</h3>
            <p className="card-subtitle">記錄每次查詢、借用、殘值、採購與核准決策之證據鏈（NFR-03）</p>
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            {['ALL', 'IMPORT', 'LEND', 'PROCURE', 'DISPOSE', 'APPROVAL'].map((intent) => (
              <button
                key={intent}
                type="button"
                className={`btn btn-sm ${intentFilter === intent ? 'btn-primary' : ''}`}
                onClick={() => setIntentFilter(intent)}
              >
                {intent}
              </button>
            ))}
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>紀錄編號</th>
                <th>時間戳記</th>
                <th>操作者 / 角色</th>
                <th>意圖</th>
                <th>摘要</th>
                <th>引用證據</th>
                <th>結果</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.log_id}>
                  <td className="mono" style={{ fontWeight: 600 }}>{log.log_id}</td>
                  <td className="mono" style={{ fontSize: '12px' }}>{log.ts}</td>
                  <td>
                    <span className="mono">{log.actor}</span>{' '}
                    <span className="badge badge-neutral">{log.role}</span>
                  </td>
                  <td><span className="badge badge-info mono">{log.intent}</span></td>
                  <td style={{ fontSize: '12.5px' }}>{log.summary}</td>
                  <td style={{ fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
                    {log.evidence.join(' · ')}
                  </td>
                  <td className="mono" style={{ fontSize: '11.5px', fontWeight: 600 }}>{log.decision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
