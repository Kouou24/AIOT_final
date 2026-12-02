import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Shield,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { NavTab, UserRole } from '../types';

interface GuideViewProps {
  role: UserRole;
  onSwitchRole: (role: UserRole) => void;
  onNavigate: (tab: NavTab) => void;
}

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  code: string;
  summary: string;
  highlights: string[];
}[] = [
  {
    role: 'member',
    title: '實驗室成員',
    code: 'MEMBER',
    summary: '日常查詢設備、借用儀器與提出採購需求草稿的一般使用者。',
    highlights: ['查詢在庫／閒置設備', '建立 M2 借用單與歸還', '執行 P1–P4 採購比價與送審'],
  },
  {
    role: 'manager',
    title: '財產管理人',
    code: 'MANAGER',
    summary: '負責實驗室財產建檔、盤點、殘值評估與送出報廢申請的管理助理。',
    highlights: ['M1 發票 OCR 財產導入建檔', 'M3 雙軌殘值估算', 'M4 產出並送出報廢申請草稿'],
  },
  {
    role: 'pi',
    title: '指導教授 (PI)',
    code: 'PI',
    summary: '具最終核准權限的計畫主持人，負責審核具法律效力的採購與報廢異動。',
    highlights: ['檢視 M3 雙軌殘值評估', '核准或退回請購單（FR-11）', '核准或退回報廢申請（變更為 DISPOSED）'],
  },
];

const RBAC_MATRIX: {
  feature: string;
  member: boolean;
  manager: boolean;
  pi: boolean;
}[] = [
  { feature: '查詢財產清冊與借用狀態（FR-09）', member: true, manager: true, pi: true },
  { feature: '借用／歸還設備（M2）', member: true, manager: true, pi: true },
  { feature: '採購需求評估、比價與送出請購單（P1–P4）', member: true, manager: true, pi: true },
  { feature: 'M1 財產導入（OCR 草稿建檔）', member: false, manager: true, pi: false },
  { feature: 'M3 雙軌殘值估算', member: false, manager: true, pi: true },
  { feature: 'M4 送交報廢申請至 PI 核准', member: false, manager: true, pi: false },
  { feature: '人工核准或退回請購／報廢（FR-11）', member: false, manager: false, pi: true },
];

const MODULE_GUIDES: {
  tab: NavTab;
  title: string;
  module: string;
  steps: string[];
}[] = [
  {
    tab: 'chat',
    title: 'Agent 對話工作台',
    module: '③ ReAct',
    steps: [
      '點擊上方「快速情境」按鈕（例如 Demo：準備深度學習工作站），或直接輸入自然語言指令。',
      '展開回覆上方的「ReAct 推理與工具呼叫軌跡」，查看 Thought → Tool Call → Observation → Guardrail 完整流程。',
      '可直接在對話內嵌的互動卡片上點擊「借用」、「直接借用免採購」、「匯出 .doc」或「送出核准單」。',
    ],
  },
  {
    tab: 'inventory',
    title: '財產清冊與借用',
    module: 'M1 · M2',
    steps: [
      '使用搜尋框與狀態篩選鈕（全部 / 在庫可用 / 閒置 <20% / 借出中 / 故障送修）快速檢索設備。',
      '點擊「借用」填入借用人代碼與預計歸還日即可完成 M2 登記；已借出設備可點擊「歸還」。',
      '切換為「財產管理人」後，可點擊右上角「M1 財產導入（OCR 草稿）」載入發票範例並建檔。',
    ],
  },
  {
    tab: 'procurement',
    title: '採購與比價精靈',
    module: 'P1 – P4',
    steps: [
      '輸入請購品名與數量，系統會先執行 P2 強制查庫存，若實驗室已有閒置設備會提示「改為借用此設備」。',
      '在 P3 表格比較 3 家廠商（含共同供應契約與電商）的正規化規格與 3 年 TCO，點選欲採購方案。',
      '右側 P4 規則引擎依 rules.yaml 即時判定小額（≤ NT$150,000）或公告門檻，並支援匯出 Word (.doc) 與送交 PI 核准。',
    ],
  },
  {
    tab: 'valuation',
    title: '殘值與報廢評估',
    module: 'M3 · M4',
    steps: [
      '從左側清單選擇設備，檢視「帳面價值（直線折舊）」與「二手市場估價區間」雙軌比較圖。',
      '系統依工作狀態、使用率與 std_class_table.csv 最低年限產出 KEEP / TRANSFER / REPAIR / DISPOSE 建議。',
      '符合報廢條件時，可匯出報廢申請草稿 (.doc)，或由財產管理人送交 PI 核准。',
    ],
  },
  {
    tab: 'audit',
    title: '人工核准與稽核',
    module: '⑦ · ⑧',
    steps: [
      '所有具法律效力的採購與報廢申請皆會進入「人工核准佇列」，左側選單會顯示待審數量徽章。',
      '切換左下角角色為「指導教授 (PI)」後，即可輸入審核意見並點擊「核准生效」或「退回」。',
      '下方「不可竄改稽核紀錄（Audit Log）」完整記錄所有操作、引用證據與決策結果，並支援依意圖篩選。',
    ],
  },
];

export const GuideView: React.FC<GuideViewProps> = ({
  role,
  onSwitchRole,
  onNavigate,
}) => {
  return (
    <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Section 1: RBAC Roles */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={16} style={{ color: 'var(--accent)' }} />
              RBAC 角色與權限介紹（DESIGN.md §4.7）
            </h3>
            <p className="card-subtitle">
              系統依使用者角色動態管制操作按鈕與 Agent Guardrail；您可隨時在下方或左下角切換身份體驗不同權限
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          {ROLE_CARDS.map((c) => {
            const isActive = role === c.role;
            return (
              <div
                key={c.role}
                style={{
                  border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                  background: isActive ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: '14px' }}>{c.title}</strong>
                    <span className="badge badge-neutral mono">{c.code}</span>
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                    {c.summary}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '12px', color: 'var(--ink-primary)' }}>
                    {c.highlights.map((h) => (
                      <li key={h} style={{ marginBottom: 2 }}>{h}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${isActive ? 'btn-primary' : ''}`}
                  disabled={isActive}
                  onClick={() => onSwitchRole(c.role)}
                >
                  <UserCheck size={13} />
                  {isActive ? '目前使用中' : `切換為 ${c.title}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Permission Matrix */}
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>功能與操作項目</th>
                <th style={{ textAlign: 'center' }}>實驗室成員 (MEMBER)</th>
                <th style={{ textAlign: 'center' }}>財產管理人 (MANAGER)</th>
                <th style={{ textAlign: 'center' }}>指導教授 (PI)</th>
              </tr>
            </thead>
            <tbody>
              {RBAC_MATRIX.map((row) => (
                <tr key={row.feature}>
                  <td style={{ fontWeight: 500 }}>{row.feature}</td>
                  {[row.member, row.manager, row.pi].map((allowed, idx) => (
                    <td key={idx} style={{ textAlign: 'center' }}>
                      {allowed ? (
                        <span className="badge badge-ok">
                          <CheckCircle2 size={11} />
                          允許
                        </span>
                      ) : (
                        <span className="badge badge-neutral" style={{ opacity: 0.65 }}>
                          <XCircle size={11} />
                          停用
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Module Operating Instructions */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={16} style={{ color: 'var(--accent)' }} />
              五大功能模組操作說明
            </h3>
            <p className="card-subtitle">點擊右側「前往頁面」可直接跳轉至對應模組進行操作</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
          {MODULE_GUIDES.map((m) => (
            <div
              key={m.tab}
              style={{
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-md)',
                padding: '14px',
                background: 'var(--bg-canvas)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: '14px' }}>{m.title}</strong>
                  <span className="module-chip">{m.module}</span>
                </div>
                <ol style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  {m.steps.map((s) => (
                    <li key={s} style={{ marginBottom: 4 }}>{s}</li>
                  ))}
                </ol>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-sm" onClick={() => onNavigate(m.tab)}>
                  前往頁面
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
