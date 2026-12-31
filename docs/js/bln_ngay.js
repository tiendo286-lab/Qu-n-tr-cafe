// Chốt tháng › Đối soát lương HRM — trang NGÀY (chốt lương theo ngày, phần việc 4; anh Tiến chốt 18/12/2026 — bản thiết kế mục 7).
// Vẽ: dòng Việc hôm nay, dải ngày (6 trạng thái ⚪ 🟠 🔵 🔒 ✅ 🔴), thanh ngày, 3 khối ca × đủ 4 cơ sở (bảng 8 cột; ô Xử lý: nút chọn · ô tích tím việc máy ·
// "✓ cách đã chọn" + Hoàn tác), chi tiết Mục · Web · HRM khi bấm dòng, dòng Cộng cả ngày, thanh Chốt ngày ở cuối trang ngày; gói lệnh Chốt ngày.
// Phép tính ở bln_ngay_tinh.js (hàm thuần — KHÔNG tính lại luật lương, vùng khoá 2); tệp này chỉ vẽ. Trang gọi: pages/bang_luong_ngay.js.
// Ngày đã chốt (phần việc 8 — mục 8): thanh Kiểm tra · Việc máy lỗi (Thử lại) · khối đỏ "HRM đổi sau chốt" (Cho máy sửa lại theo số đã chốt · Anh tự sửa trên HRM ·
// Mở lại ngày; dòng đã về: xanh "Đã về như lúc chốt" kèm lịch sử) · Lịch sử sửa HRM (cũ → mới, không nút) · ô Xử lý: nhãn sau chốt + "Lịch sử HRM ca này".
import { LUONG_LECH } from './bang_luong_ngay_tinh.js?v=2026.12.31.1';
import { LOI_CAN, LOI_SO, SUA_SOM_XUNG_SAP, chuLoi, chuThieu, congNgay, dongKhoa, ghiChu, loiChot, loiNgay, mayDem, nhomNgay, sauTinh, soHrm, soWeb, suaSom, tienDong, tienTc, trangNgay } from './bln_ngay_tinh.js?v=2026.12.31.1';
import { chiLoiMay, chuDoi2, lsDong, lsNgay, tenViec, tienDich, tienHrm } from './bln_sau_tinh.js?v=2026.12.31.1';
import { ttSo } from './bln_may.js?v=2026.12.31.1';
import { ctHrm } from './hrm_ct.js?v=2026.12.31.1';
import { html } from './ui.js?v=2026.12.31.1';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const so0 = (n) => (Number(n) ? vnd(n) : '');   // số 0 ẩn (dòng khớp mỏng)
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const luc = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/.exec(String(t || '')); return m ? `${m[4]}:${m[5]} ${m[3]}/${m[2]}` : String(t || ''); };
const c7 = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export const tenNgay = (d) => `${THU[new Date(`${d}T00:00:00Z`).getUTCDay()]} ${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

// dấu + tên trạng thái ngày (bản thiết kế mục 4)
export const TRANG = { cho_duyet: ['⚪', 'Chờ duyệt'], can_xu_ly: ['🟠', 'Cần xử lý'], san_sang: ['🔵', 'Sẵn sàng chốt'], da_chot: ['🔒', 'Đã chốt'], khop: ['✅', 'Khớp'], doi: ['🔴', 'HRM đổi sau chốt'] };
const TEN_KHOI = { 'Sáng': 'Ca Sáng', 'Chiều': 'Ca Chiều', 'Tối': 'Ca Tối', LLB: 'Lela Box', khoan: 'Khoản cộng / trừ không theo ca' };
const NHAN = { nghi: ['nghỉ', 'ng'], ho: ['làm hộ', 'ho'], x2: ['x2', 'x2'], tc: ['thông ca', 'ho'], tm: ['trả ngoài', 'tm'], ft: ['lương tháng', 'ft'], xem: ['chấm trên HRM', 'ft'],
  tv: ['thử việc · không lương', 'hr'], nv: ['nghỉ việc · không lương', 'hr'], kdb: ['kế toán · không tính định biên, không báo lệch', 'hr'] };

export const NGAY_CSS = `
#bln .btn,#bln h2,#bln h3,#bln h4,#bln details>summary,#bln .bln-t8 th{text-transform:none;letter-spacing:0}
#bln .btn.nau{background:#9a5a2b;border-color:#9a5a2b;color:#fff}#bln .btn.nau[disabled]{background:#ebe4da;border-color:#ebe4da;color:#9a8f84}
#bln .bln-lk{font:inherit;background:none;border:0;padding:0;margin:0;color:#9a5a2b;font-weight:700;cursor:pointer}#bln .bln-lk:disabled{color:#cbbfb2;cursor:default}
#bln .bln-chip{display:inline-block;border-radius:999px;padding:3px 11px;font-size:13px;font-weight:600;white-space:nowrap;line-height:1.35}
#bln .bln-chip.cam{background:#fde9c8;color:#8a4b00}#bln .bln-chip.xanh{background:#dde8fb;color:#1f4f82}#bln .bln-chip.do{background:#fbdcd8;color:#a02a1f}
#bln .bln-chip.tim{background:#ebe5fb;color:#5b3fa8}#bln .bln-chip.xam{background:#ebe5dc;color:#5c5148}#bln .bln-chip.la{background:#e1f1e1;color:#1f6b35}
#bln .bln-viec{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0;padding:12px 16px;background:#fffdf9;border:1px solid #eadfce;border-radius:14px;font-size:14px}
#bln .bln-viec .r{margin-left:auto}
#bln #bln-daiw{background:none;border:0;padding:0;margin:0 0 12px}
#bln .bln-dai{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:5px}
#bln .bln-o{font:inherit;min-width:0;border-radius:9px;padding:6px 2px 7px;text-align:center;border:1px solid #e3dccf;background:#f3efe9;color:#6b5d52;cursor:pointer;display:flex;flex-direction:column;align-items:center;line-height:1.25}
#bln .bln-o .ql{font-size:10px;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;font-weight:700}#bln .bln-o .ql.xong{color:#1f7a3a}#bln .bln-o .ql.cho{color:#b45309}#bln .bln-o .th{font-size:11px}#bln .bln-o b{display:block;font-size:17px;font-weight:800}#bln .bln-o .ch{font-size:10px;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;min-height:14px}
#bln .bln-o.khop{background:#edf7ed;border-color:#bfe0c4;color:#1f6b35}#bln .bln-o.doi{background:#fdecea;border-color:#f1b3ad;color:#a02a1f}
#bln .bln-o.da_chot{background:#f1ecfb;border-color:#cdbff0;color:#5b3fa8}#bln .bln-o.can_xu_ly{background:#fff1dc;border-color:#f0c27a;color:#8a4b00}
#bln .bln-o.san_sang{background:#e7effb;border-color:#a9c3e8;color:#1f4f82}#bln .bln-o.tuong{background:#f8f5f0;border-color:#ece5da;color:#c2b7aa}
#bln .bln-o.nay{border-style:dashed;border-color:#a08a74;background:#fbf8f3;color:#5c5148}#bln .bln-o.cur{border:2px solid #8a5a2b;box-shadow:0 1px 5px rgba(90,60,30,.25);padding:5px 1px 6px}
#bln #bln-ngay{background:#fffdf9;border:1px solid #eadfce;border-radius:16px;padding:16px 18px 16px}
#bln #bln-ngay.khoa{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px;align-items:start;background:none;border:0;padding:0}
#bln #bln-ngay.khoa>.bln-chinh{background:#fffdf9;border:1px solid #eadfce;border-radius:16px;padding:16px 18px;min-width:0}
#bln .bln-ben{display:flex;flex-direction:column;gap:12px}#bln .bln-ben .the{background:#fffdf9;border:1px solid #eadfce;border-radius:14px;padding:14px 16px;font-size:13px;line-height:1.5;color:#4a3a2e}
#bln .bln-ben .the h3{margin:0 0 6px;font-size:15px;color:#2b211b}#bln .bln-ben .the p{margin:0 0 6px}#bln .bln-ben .the .mo{color:#7a6e64}
#bln .bln-thanh{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start;margin:0 0 12px}
#bln .bln-th-1{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}#bln .bln-th-ngay{font-size:24px;font-weight:800;color:#2b211b}
#bln .bln-th-1 .bln-lk{font-size:13px}#bln .bln-th-meta{font-size:12.5px;color:#7a6e64;margin-top:4px}
#bln .bln-th-r{display:flex;flex-direction:column;gap:3px;align-items:flex-end;text-align:right;font-weight:700;font-size:13.5px}
#bln .cam{color:#b45309;font-weight:700}#bln .tim{color:#5b3fa8;font-weight:700}#bln .ok{color:#1f7a3a;font-weight:700}#bln .am{color:#a02a1f}#bln .duong{color:#a3540b}#bln .do{color:#a02a1f}
#bln .bln-ld{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 8px}#bln .bln-ld h3{margin:0;font-size:17px;color:#2b211b}
#bln .bln-loc{display:flex;gap:6px;flex-wrap:wrap}#bln .bln-loc button{font:inherit;font-size:13px;font-weight:600;padding:4px 12px;border-radius:999px;border:1px solid #e0d5c6;background:#efe8de;color:#4a3a2e;cursor:pointer}
#bln .bln-loc button.on{background:#2b211b;border-color:#2b211b;color:#fff}
#bln .bln-giai{font-size:12.5px;color:#5c5148;line-height:1.55;margin:0 0 12px}#bln .bln-giai b{color:#2b211b}
#bln section.bln-ca{margin:14px 0 6px}
#bln .bln-ca-dau{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#f3ece2;border-radius:10px;padding:8px 12px;margin:0 0 8px;font-size:13px;color:#4a3a2e}
#bln .bln-ca-dau strong{font-size:16px;color:#2b211b}#bln .bln-ca-dau .r{margin-left:auto}
#bln section.bln-ca>.bln-cuon{border:1px solid #eadfce;border-radius:10px;background:#fff}
#bln table.bln-t8{border-collapse:collapse;table-layout:fixed;width:100%;min-width:860px;font-size:13px}
#bln .bln-t8 th,#bln .bln-t8 td{border-bottom:1px solid #f0e8dc;padding:7px 8px;text-align:right;vertical-align:top}
#bln .bln-t8 th{background:#f6f0e7;font-weight:600;color:#4a3a2e;font-size:12.5px}#bln .bln-t8 .t{text-align:left}#bln .bln-t8 tbody tr:last-child td{border-bottom:0}
#bln .bln-t8 td.bln-csn{white-space:normal}#bln .bln-t8 td.bln-csn b{font-size:13.5px;color:#2b211b}
#bln .bln-csx{font-size:12px;color:#7a6e64;line-height:1.4;margin-top:1px}#bln .bln-csx .db1{color:#4a3f37;font-weight:600}#bln .bln-csx .db1.do{color:#a02a1f;font-weight:700}#bln .bln-csx .db1.cam{color:#b45309;font-weight:700}#bln .bln-csx .db2{font-size:11px}#bln .bln-csx .bln-nut.r{margin-top:3px}
#bln .bln-t8 tr.bln-dong{cursor:pointer}#bln .bln-t8 tr.bln-dong:hover td:not(.bln-csn){background:#fdfaf5}#bln .bln-t8 tr.bln-dong.mo td:not(.bln-csn){border-bottom:0;background:#fdfaf5}
#bln .bln-t8 td.bln-ten{white-space:normal;overflow-wrap:anywhere}#bln .bln-nm{font-weight:600;color:#2b211b}
#bln .bln-ghi{font-size:12px;color:#7a6e64;line-height:1.4}#bln .bln-ghi.do{color:#a02a1f}
#bln .bln-t8 td.bln-xl{white-space:normal;text-align:left}
#bln .bln-kb{border:1px solid #eadfce;border-radius:10px;background:#fff;margin-top:8px}#bln .bln-kb table.bln-t8{min-width:600px}#bln .bln-kb td.ca,#bln .bln-kb td.cs{text-align:left;font-weight:600;color:#2b211b}
#bln .bln-kb td.so{font-variant-numeric:tabular-nums}#bln .bln-kb td.so.do{color:#a02a1f;font-weight:700}#bln .bln-kb .bln-lsd{font-size:12px;color:#7a6e64;line-height:1.45;margin-top:4px}
#bln .bln-kb .bln-lsd b{display:block;color:#4a3a2e;font-weight:600}#bln .bln-kb .bln-lsd .do{color:#a02a1f}#bln .bln-kb .bln-lsd .ok{color:#2e7d4f}
#bln .bln-an{font-size:12.5px;color:#7a6e64;padding:8px 2px}#bln .bln-xl .bln-can,#bln .bln-xl .bln-da{margin:1px 0}
#bln .bln-rs{display:flex;flex-direction:column;gap:3px;margin-top:3px}
#bln .bln-nut.r{display:flex;align-items:center;gap:7px;border:0;background:none;padding:0;margin:0;color:#2b211b;font-weight:400;font-size:13px;text-align:left;border-radius:0;white-space:normal;cursor:pointer}
#bln .bln-nut.r::before{content:'';flex:0 0 13px;height:13px;border:1.5px solid #6b5d52;border-radius:50%;box-sizing:border-box;background:#fff}
#bln .bln-nut.r:hover::before{border-color:#9a5a2b;background:#f6e7d6}#bln .bln-nut.r:disabled{opacity:.5}
#bln .bln-goiy{font-size:12px;color:#1f4f82;font-weight:600;line-height:1.35;margin:1px 0 3px}#bln .bln-nut.r.goiy{font-weight:700;color:#1f4f82}#bln .bln-nut.r.goiy::before{border:2px solid #1f4f82;background:#e8f0fa}
#bln .bln-lk.ht{color:#b45309;margin-left:4px}
#bln .bln-tich{display:flex;gap:6px;align-items:flex-start;color:#5b3fa8;cursor:pointer;margin:2px 0}#bln .bln-tich b{font-weight:700}
#bln .bln-tich input{accent-color:#6d4bc2;margin-top:2px;width:15px;height:15px;flex:0 0 auto}
#bln .bln-so{display:block;font-size:11.5px;margin-left:22px;color:#5c5148}#bln .bln-so.chua{color:#b3261e}#bln .bln-so.cho{color:#8a5a00}#bln .bln-so.ok{color:#137333}#bln .bln-so.xanh{color:#1f4f82}
#bln .bln-chip-h{display:inline-block;background:#ebe5dc;color:#4a3a2e;border-radius:999px;padding:1px 9px;font-weight:600;font-size:12.5px;margin-right:5px}
#bln .bln-t8 tr.bln-ctr td{background:#fdfaf5;text-align:left;white-space:normal;padding:2px 8px 14px 28px}
#bln .bln-ct{border-left:3px solid #cdbff0;padding:6px 0 4px 16px;max-width:780px}#bln .bln-ct-h{font-size:13px;margin:0 0 6px;color:#2b211b}
#bln .bln-ct table{border-collapse:separate;border-spacing:0;font-size:13px;width:100%;border:1px solid #eadfce;border-radius:10px;overflow:hidden;background:#fff}
#bln .bln-ct th,#bln .bln-ct td{padding:6px 10px;text-align:left;vertical-align:top;border-top:1px solid #f0e8dc}#bln .bln-ct th{background:#f6f0e7;border-top:0;font-weight:600;font-size:12.5px}
#bln .bln-ct td:first-child{font-weight:600;color:#2b211b;width:30%}
#bln .bln-ct .bln-ctl{margin-top:8px;display:flex;flex-direction:column;gap:3px;font-size:12px;color:#5c5148}
#bln .bln-t8 tr.bln-trong td,#bln .bln-t8 tr.bln-gap td{color:#7a6e64}
#bln .bln-cong{border:1px solid #eadfce;border-radius:12px;padding:11px 14px;margin:16px 0 12px;background:#fbf7f1;font-size:13px;color:#4a3a2e;display:flex;flex-direction:column;gap:5px}
#bln .bln-cong strong{color:#2b211b}
#bln .bln-tiendo{border:1px solid #cfc3ee;background:#f8f5ff;border-radius:10px;padding:9px 12px;margin:8px 0;font-size:13px}#bln .bln-tiendo.xong{border-color:#bfe0c6;background:#f3faf4}#bln .bln-tiendo .td-1{display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap}
#bln .bln-tiendo .td-thanh{height:8px;border-radius:5px;background:#e6e0f5;margin:6px 0 4px;overflow:hidden}#bln .bln-tiendo .td-thanh i{display:block;height:100%;background:#5b3fb8;border-radius:5px;transition:width .4s}#bln .bln-tiendo.xong .td-thanh i{background:#137333}#bln .bln-tiendo .td-2{font-size:12px;color:#5c5148}#bln .bln-tiendo .td-2.red{color:#b3261e}
#bln .bln-vm{width:100%;border-collapse:collapse;font-size:12.5px;background:#fff;border:1px solid #eadfce;border-radius:8px;margin-bottom:6px}#bln .bln-vm th,#bln .bln-vm td{padding:6px 8px;border-bottom:1px solid #f1e9dc;text-align:right;white-space:nowrap;vertical-align:top}#bln .bln-vm .t{text-align:left}#bln .bln-vm td:last-child{white-space:normal;min-width:180px}#bln .bln-vm th{font-weight:600;color:#5c5148;background:#faf5ec}
#bln .bln-som-thanh{border-color:#cfc3ee;background:#f8f5ff;margin-bottom:10px}#bln .btn.tim-btn{background:#5b3fb8;border-color:#5b3fb8;color:#fff}#bln .btn.tim-btn:disabled{opacity:.45}#bln .bln-som{margin-top:3px;font-size:12px}
#bln .bln-chot-thanh{border:1.5px solid #e3cf9f;border-radius:12px;padding:14px 16px;background:#fffaf0;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap}
#bln .bln-chot-thanh>div{flex:1 1 320px;min-width:0}#bln .bln-chot-thanh>.btn{flex:0 0 auto}#bln .bln-chot-thanh h3{margin:0 0 4px;font-size:16px;color:#2b211b}#bln .bln-chot-thanh .st-meta{margin-top:4px}
#bln .bln-sauchot{display:flex;flex-direction:column;gap:10px;margin:0 0 8px}
#bln .bln-kiem-w{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px}#bln .bln-kiem-w .st{min-width:0;overflow-wrap:anywhere}
#bln .bln-khoi{border:1px solid #eadfce;border-radius:12px;padding:10px 14px;background:#fff}#bln .bln-khoi.do{border-color:#f1c4be;background:#fdf3f1}
#bln .bln-khoi>h3{margin:0 0 4px;font-size:15px}#bln .bln-khoi.do>h3{color:#a02a1f}
#bln .bln-doi-h{margin:2px 0 8px;font-size:17px;color:#a02a1f}#bln #bln-doi.khong .bln-doi-h{color:#2b211b}
#bln .bln-sau-dong{border:1px solid #eadfce;border-radius:12px;padding:12px 14px;margin:0 0 10px;background:#fff;display:flex;flex-direction:column;gap:6px;font-size:13px;overflow-wrap:anywhere}
#bln .bln-sau-dong.doi{border-color:#f1c4be;background:#fdf1ef}#bln .bln-sau-dong.ve,#bln .bln-sau-dong.khop{border-color:#bfe0c4;background:#eef7ee}
#bln .bln-sau-dong.dang_sua,#bln .bln-sau-dong.cho_anh{border-color:#c6d5ec;background:#f2f6fc}
#bln .bln-sau-dong .dau{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center}#bln .bln-sau-dong .dau strong{font-size:14px;color:#2b211b}
#bln .bln-sau-dong .tt{font-weight:600}#bln .bln-sau-dong.doi .tt,#bln .bln-sau-dong.do .tt{color:#b3261e}#bln .bln-sau-dong.dang_sua .tt,#bln .bln-sau-dong.cho_anh .tt{color:#1f4f82}#bln .bln-sau-dong.ve .tt{color:#137333}
#bln .bln-hai{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:stretch}
#bln .bln-hai .o{background:#fff;border:1px solid #eadfce;border-radius:8px;padding:7px 10px}#bln .bln-hai .o small{display:block;color:#7a6e64;font-size:12px}#bln .bln-hai .mt{align-self:center;color:#a02a1f;font-weight:700}
#bln .bln-sau-ls,#bln .bln-lsd{font-size:12px;color:#5c5148;line-height:1.45;overflow-wrap:anywhere}
#bln .bln-sau-nut{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#bln .bln-ls-h{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 2px}#bln .bln-ls-h h3{margin:0;font-size:17px;color:#2b211b}
#bln .bln-ls{margin:0}#bln .bln-ls summary{cursor:pointer;font-size:12.5px;color:#7a6e64;list-style:none}#bln .bln-ls summary::-webkit-details-marker{display:none}
#bln .bln-ls ol{list-style:none;margin:8px 0 0;padding:0;border:1px solid #eadfce;border-radius:10px;background:#fff}
#bln .bln-ls li{display:grid;grid-template-columns:100px minmax(0,1fr);gap:10px;padding:8px 12px;border-top:1px solid #f0e8dc;font-size:13px;overflow-wrap:anywhere}#bln .bln-ls li:first-child{border-top:0}
#bln .bln-ls li .mo{color:#7a6e64}
#bln .bln-nh{border:1.5px solid #f0c27a;background:#fffaf0;border-radius:12px;padding:12px 14px;margin:0 0 12px}#bln .bln-nh.xong{border-color:#bfe0c4;background:#f3faf4}
#bln .bln-nh>h3{margin:0 0 4px;font-size:15px;color:#8a4b00}#bln .bln-nh.xong>h3{color:#1f6b35}#bln .bln-nh>.st-meta{margin:0 0 6px;overflow-wrap:anywhere}
#bln .bln-nh-dong{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding:9px 0 3px;border-top:1px solid #efe2c9;font-size:13.5px}
#bln .bln-nh-dong .ten{flex:1 1 260px;min-width:0;overflow-wrap:anywhere}#bln .bln-nh-dong .ten strong{color:#2b211b}
#bln .bln-nh-dong .nut{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}#bln .bln-nh-dong .nut .btn{white-space:normal;text-align:left}
@media (max-width:1100px){#bln #bln-ngay.khoa{grid-template-columns:minmax(0,1fr)}}
@media (max-width:900px){#bln .bln-dai{grid-template-columns:repeat(8,minmax(0,1fr))}}
@media (max-width:600px){#bln .bln-dai{grid-template-columns:repeat(7,minmax(0,1fr))}#bln #bln-ngay{padding:12px 10px}#bln .bln-th-r{align-items:flex-start;text-align:left}#bln .bln-hai{grid-template-columns:minmax(0,1fr)}#bln .bln-hai .mt{display:none}#bln .bln-ls li{grid-template-columns:minmax(0,1fr)}}
`;

// ---- trạng thái mọi ngày của tháng (dải ngày). muc(d) = mục ngày của máy chủ (app_bln_thang); rowsOf(d) = dòng bangLuongNgay; ctxOf(d) = ngữ cảnh bln_ngay_tinh
//      docOf(d) (rà soát lần 6) = sổ của ngày đã đọc (app_bln_ngay_doc): ngày đã chốt còn việc lỗi chỉ đếm việc anh phải làm (loiChot) — chưa đọc thì số máy chủ
export const cacTrang = ({ ds, homNay, muc, rowsOf, ctxOf, docOf = null }) => ds.map((d) => {
  const tt = muc(d) || {}, rows = rowsOf(d), ctx = ctxOf(d), loiCan = tt.chot && Number(tt.may?.loi) > 0 && docOf ? loiChot({ d, rows, ctx, doc: docOf(d), tt }) : null;
  return { d, ...trangNgay({ d, homNay, tt, fileMoi: !!tt.file_moi, rows, ctx, loiCan }) }; });

// ngày mở khi vào trang: ngày cũ nhất theo thứ tự ưu tiên cần xử lý → HRM đổi sau chốt → sẵn sàng chốt → máy đang sửa; không có thì hôm qua
export function ngayMo(T, homNay, ds) {
  for (const k of ['can_xu_ly', 'doi', 'san_sang', 'da_chot']) { const t = T.find((x) => x.trang === k); if (t) return t.d; }
  const hq = c7(homNay, -1); return ds.includes(hq) ? hq : ds.filter((d) => d < homNay).pop() || ds[0];
}

// ---- dòng Việc hôm nay (bản vẽ 18/12: các ô màu + nút Chốt mọi ngày sẵn sàng kèm ngày). o.homNay để đếm ngày còn buổi chờ duyệt / chờ file (ngày đã qua)
export function viecNayHtml(T, { coChot = true, homNay = '' } = {}) {
  const n = (k) => T.filter((t) => t.trang === k).length, cx = n('can_xu_ly'), doi = n('doi'), ss = n('san_sang');
  const loi = T.filter((t) => t.trang === 'da_chot' && Number(t.n?.loi) > 0).length;   // ngày đã chốt còn việc máy lỗi (rà soát lần 5): ô riêng, không gộp "máy đang sửa"
  // rà soát lần 7: "máy đang sửa" chỉ ngày còn việc máy chờ; ngày đã chốt không còn việc máy, không lỗi phải làm → ô "còn dòng chưa khớp HRM" (như dải ngày)
  const dang = T.filter((t) => t.trang === 'da_chot' && !(Number(t.n?.loi) > 0) && Number(t.n?.dang) > 0).length, chuaK = n('da_chot') - loi - dang;
  const qua = T.filter((t) => t.trang === 'cho_duyet' && (!homNay || t.d < homNay)), cd = qua.filter((t) => /buổi/.test(t.vi)).length, cf = qua.filter((t) => /file/.test(t.vi)).length;
  const ss2 = T.filter((t) => t.trang === 'san_sang').map((t) => dm(t.d)), ssC = ss2.length > 4 ? `${ss2.slice(0, 4).join(', ')}…` : ss2.join(', ');
  const nh = T.filter((t) => t.trang === 'can_xu_ly').reduce((a, t) => a + (Number(t.n?.nh) || 0), 0);   // ca Nghỉ hẳn chờ Chủ chọn tiền (30/12) — ngày còn buổi chưa duyệt đã đếm ở ô "chờ Quản lý tổng duyệt"
  const chip = [[cx, 'cam', 'ngày cần xử lý'], [nh, 'cam', 'ca nghỉ hẳn chờ Chủ chọn tiền'], [ss, 'xanh', 'ngày sẵn sàng chốt'], [doi, 'do', 'ngày HRM đổi sau chốt'], [loi, 'do', 'ngày có việc máy lỗi'], [dang, 'tim', 'ngày máy đang sửa'], [chuaK, 'tim', 'ngày còn dòng chưa khớp HRM'], [cd, 'xam', 'ngày chờ Quản lý tổng duyệt'], [cf, 'xam', 'ngày chờ file HRM']].filter(([k]) => k);
  return html`<div id="bln-viec-nay" class="bln-viec"><strong>Việc hôm nay:</strong>${chip.length ? chip.map(([k, c, t]) => html`<span class="bln-chip ${c}">${k} ${t}</span>`) : html`<span class="mo">không còn việc</span>`}${ss && coChot
    ? html`<button type="button" class="btn sm nau r" id="bln-chot-het">Chốt mọi ngày sẵn sàng (${ssC})</button>` : ''}</div>`;
}

// ---- dải ngày (bản vẽ: thứ · ngày · chữ trạng thái Khớp / Đổi · n / Máy · n / Cần · n / Sẵn sàng / còn n buổi; ngày chưa tới mờ, hôm nay viền đứt)
const THU2 = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const thu2 = (d) => THU2[new Date(`${d}T00:00:00Z`).getUTCDay()];
const chuO = (t, homNay) => {
  if (t.trang === 'khop') return 'Khớp';
  if (t.trang === 'doi') return `Đổi · ${t.n.do}`;
  if (t.trang === 'da_chot') return Number(t.n.loi) ? `Lỗi · ${t.n.loi}` : t.n.dang ? `Máy · ${t.n.dang}` : 'Đã chốt';   // việc máy lỗi (rà soát lần 5)
  if (t.trang === 'can_xu_ly') return `Cần · ${t.n.chon + (Number(t.n.nh) || 0)}`;   // + ca Nghỉ hẳn chưa chọn tiền (30/12)
  if (t.trang === 'san_sang') return 'Sẵn sàng';
  if (homNay && t.d === homNay) return 'hôm nay';
  if (homNay && t.d > homNay) return '';
  return /còn \d+ buổi/.test(t.vi || '') ? '' : /file/.test(t.vi || '') ? 'chờ file' : '';   // còn buổi chưa duyệt: dòng QLT đã ghi
};
// dòng Quản lý tổng (anh Tiến 22/12: "cần biết ngày nào quản lý tổng đã chốt xong" → chọn "đã duyệt xong hết buổi"): ngày đã qua ghi QLT ✓ / QLT còn N
const qlO = (t, homNay) => { if (!homNay || t.d >= homNay) return ''; const q = Number(t.n?.qlt) || 0;
  return html`<span class="ql ${q ? 'cho' : 'xong'}">${q ? `QLT còn ${q}` : 'QLT ✓'}</span>`; };
export const daiHtml = (T, cur, homNay = '') => html`<div class="bln-dai" role="tablist" aria-label="Các ngày trong tháng">${T.map((t) => {
  const tuong = t.trang === 'cho_duyet' && homNay && t.d > homNay, nay = homNay && t.d === homNay && t.trang === 'cho_duyet';
  return html`<button type="button" class="bln-o ${t.trang}${tuong ? ' tuong' : ''}${nay ? ' nay' : ''}${t.d === cur ? ' cur' : ''}" data-d="${t.d}" data-trang="${t.trang}" title="${dm(t.d)}: ${t.vi}${homNay && t.d < homNay ? (Number(t.n?.qlt) ? ` · Quản lý tổng còn ${t.n.qlt} buổi chưa duyệt` : ' · Quản lý tổng đã duyệt xong') : ''}"><span class="th">${thu2(t.d)}</span><b>${t.d.slice(8)}</b><span class="ch">${chuO(t, homNay)}</span>${qlO(t, homNay)}</button>`; })}</div>`;

// ---- mỗi dòng một khoá (như soChot: dongKhoa, trùng thì thêm #2, #3… theo thứ tự nhomNgay)
const dongCua = (N) => { const m = new Map(), dem = new Map();
  for (const b of N) for (const c of b.cs) for (const r of c.rows) { const g = dongKhoa(r), n = (dem.get(g) || 0) + 1; dem.set(g, n); m.set(r, n > 1 ? `${g}#${n}` : g); }
  return m; };
const laCan = (x) => x.nhom === 'a' || x.nhom === 'b';   // dòng cam + dòng tím

const dau = (c) => `${c > 0 ? '+' : '−'}${vnd(Math.abs(c))}`;
const chenhHtml = (c) => (c == null || !Number(c) ? '' : html`<span class="${Math.abs(c) < LUONG_LECH ? 'mo' : c < 0 ? 'am' : 'duong'}">${dau(c)}</span>`);
const tienWeb = (v, r) => (v != null ? so0(v) : html`<span class="${r.nhan?.includes('tm') ? 'red' : 'mo'}">${r.nhan?.includes('ft') ? 'lương tháng' : r.nhan?.includes('tm') ? 'chưa ghi' : '—'}</span>`);
// tiền ăn thông ca (bản vẽ: số trên, nguồn dưới); "HRM ghi …" = HRM có phụ cấp ca khác — chỉ để xem (không vào chênh) nên chữ xám
const tcHtml = (tc) => (!tc.tien && tc.hrmKhac == null ? '' : html`${tc.tien ? html`${vnd(tc.tien)}<div class="bln-ghi">${tc.nguon === 'hrm' ? 'HRM tự cộng' : 'phiếu cộng'}</div>` : ''}${tc.hrmKhac != null ? html`<div class="bln-ghi">HRM ghi ${vnd(tc.hrmKhac)}</div>` : ''}`);
// nhãn ghi dưới tên bằng chữ xám (bản vẽ: "Nhãn trang bây giờ có vẫn giữ, ghi dưới tên"); nhãn mà ghi chú đã nói thì bỏ cho khỏi lặp
const LAP = { nghi: /nghỉ:/i, ho: /làm hộ/i, ft: /lương tháng/i, tc: /thông ca/i, tm: /trả ngoài/i, xem: /chấm trực tiếp|chấm trên hrm/i };
const nhanChu = (r, gc = '') => [...(r.nhan || []).filter((n) => NHAN[n] && !(LAP[n] && LAP[n].test(gc))).map((n) => NHAN[n][0]), r.kieu === 'hrm' ? 'không có ca trên web' : '', r.kieu === 'khoan' ? 'không theo ca' : ''].filter(Boolean);
const nhanHtml = (r, gc = '') => { const ds = nhanChu(r, gc); return ds.length || r.maWeb ? html`<div class="bln-ghi bln-nhan">${r.maWeb ? html`<span data-maweb="${r.maWeb}">mã web ${r.maWeb}</span>${ds.length ? ' · ' : ''}` : ''}${ds.join(' · ')}</div>` : ''; };

// nút chọn kiểu nút tròn của bản vẽ (data-link: 'bu' = Bù vào web / Bỏ bù — thêm data-bu / data-bobu để dùng hàm Bù sẵn có của trang)
export const nutChon = (b) => html`<button type="button" class="bln-nut r${b.cach === 'tu_sua' ? ' ch' : ''}${b.goiY ? ' goiy' : ''}" data-chon="${b.k}"${b.link ? html` data-link="${b.link}"` : ''}${b.link === 'bu' ? html` data-bu="${b.k}"` : ''}>${b.chu}</button>`;
export const nutHoan = (b) => html`<button type="button" class="bln-lk ht" data-hoan="${b.k}"${b.link ? html` data-link="${b.link}"` : ''}${b.link === 'bu' ? html` data-bobu="${b.k}"` : ''}>Hoàn tác</button>`;
// ô tích một việc máy — chữ "Máy" đậm như bản vẽ (đã chốt: khoá, kèm chữ trạng thái trong sổ máy của ngày)
const chuMay = (c) => { const m = /^(Máy)(\s.*)$/.exec(c || ''); return m ? html`<b>${m[1]}</b>${m[2]}` : c; };
const tichHtml = (t, o) => { const s = o.so ? t.ks.map((k) => o.so.get(String(k))).find(Boolean) : null, st = s ? ttSo({ ...s, d: s.ngay }) : null;
  return html`<label class="bln-tich"><input type="checkbox" data-tich="${t.k}" data-ks="${t.ks.join(',')}" ${t.bat ? 'checked' : ''} ${o.khoa || t.hoan ? 'disabled' : ''}> <span>${chuMay(t.chu)}</span></label>${st ? html`<span class="bln-so ${st[0]}">${st[1]}</span>` : ''}`; };
const xlHtml = (x, o) => {
  if (x.nhom === 'khop') return html`<span class="${x.ly === '✓ Khớp' ? 'ok' : 'mo'}">${x.ly}</span>`;
  if (x.nhom === 'c') { const m = /^Theo HRM( · )?(.*)$/.exec(x.ly || ''); return m ? html`<span class="bln-chip-h">Theo HRM</span><span class="mo">${m[2]}</span>` : html`<span class="mo">${x.ly}</span>`; }
  const da = []; for (const c of x.cho) if (c.xong && !da.some((b) => b.k === c.xong.k && b.chu === c.xong.chu)) da.push(c.xong);
  return html`${da.map((b) => html`<div class="bln-da"><span class="ok">✓ ${b.chu}</span>${o.khoa ? '' : html` ${nutHoan(b)}`}</div>`)}${x.con
    ? html`<div class="bln-can"><div class="cam">${x.ly}</div>${x.goiY ? html`<div class="bln-goiy">${x.goiY}</div>` : ''}${o.khoa ? '' : html`<div class="bln-rs">${x.nut.map(nutChon)}</div>`}${x.mk ? html`<div class="mo bln-mk">${x.mk}</div>` : ''}</div>` : ''}${x.tich.map((t) => tichHtml(t, o))}`;
};

// ---- "Sửa các dòng đã chọn" (28/12/2026 — tệp 363): dòng máy đã nhận việc trước khi chốt ngày → khoá lựa chọn; dưới ô Xử lý ghi trạng thái từng việc
//      mà ô tím chưa ghi (việc anh chọn: Máy gỡ lịch, Máy bù cả ca), nút Thử lại việc lỗi và Mở lại dòng (chỉ Chủ).
//      Rà soát 31/12 lần 5: nút Thử lại việc lỗi chỉ hiện khi việc còn cần và máy chủ cho làm (o.som.cach — cachLoi 'thu'); gỡ lịch đã gỡ một phần rồi lỗi
//      (máy chủ từ chối — GO_DO), việc dòng nay không cần nữa (sau Mở lại dòng anh chọn khác)… thì ghi anh phải làm gì (chuLoi), không nút.
const somXl = (k, x, o) => { if (!o.som?.khoa.has(k)) return '';
  const tk = new Set(x.tich.flatMap((t) => t.ks.map(String))), ds = o.som.may.filter((s) => s.dong === k && !['huy', 'lam_lai'].includes(s.trang));
  return html`<div class="bln-som" data-som="${k}"><div class="tim">🔒 Máy đã nhận việc — dòng khoá</div>${ds.map((s) => { const st = ttSo({ ...s, d: s.ngay }), c = LOI_SO.has(s.trang) ? o.som.cach?.get(String(s.id)) || 'thu' : '';
    return html`${tk.has(String(s.k)) ? '' : html`<div class="bln-so ${st[0]}" style="margin-left:0">Máy ${tenViec({ ...s, d: s.ngay })} — ${st[1]}</div>`}${c === 'thu' && !o.khoaT ? (s.trang === 'loi' && o.chu
      ? html`<div><button type="button" class="bln-lk" data-thulaisom="${s.id}">Thử lại việc lỗi</button></div>` : '') : c ? html`<div class="${LOI_CAN.has(c) ? 'cam' : 'mo'} bln-loi-ly" data-loily="${c}">Việc lỗi này: ${chuLoi(c, s, { thang: o.khoaT })}</div>` : ''}`; })}${o.chu && !o.khoaT
    ? html`<div><button type="button" class="bln-lk" data-modong="${k}">Mở lại dòng</button></div>` : ''}</div>`; };

// ---- chi tiết khi bấm vào dòng: Mục · Web · HRM, rồi nhãn, phiếu web (+ phiếu nhập tay), phiếu HRM, chi tiết nguồn HRM
const ctHtml = (r, x, o) => {
  const w = r.web, h = r.hrm && !r.hrm.khongCa ? r.hrm : null, tm = r.tienMat, W = soWeb(r), H = soHrm(r), t = tienDong(r), tc = tienTc(r, o.rows), lam = r.kieu === 'lam';
  const vr = (a, b) => (a || b ? `${a || '?'} – ${b || '?'}` : '—'), it = (cot) => (r.items || []).filter((i) => i.cot === cot && i.loai !== 'tc');
  const lyDo = (ds) => ds.map((i) => `${vnd(i.tien)}${i.sub ? ` (${i.sub})` : i.lyDo ? ` (${i.lyDo})` : ''}`).join(' · ');
  const phH = (tru) => (r.hrm?.phieuDs || []).filter((p) => !!p.tru === tru && !/thông ca/.test(p.khop || '')).map((p) => `${vnd(p.tien)}${p.ten ? ` (${p.ten})` : ''}`).join(' · ');
  const phatH = h ? [h.qi > 0 && `thiếu check in ${vnd(h.qi)}`, h.qo > 0 && `thiếu check out ${vnd(h.qo)}`, H.tu > 0 && `HRM tự phạt ca ${vnd(H.tu)}`].filter(Boolean).join(' · ') : '';   // phần còn lại: đi muộn / về sớm
  const thieu = r.hrm ? chuThieu(r.hrm, lam) : '', may = x.tich.filter((z) => z.bat).map((z) => z.chu).join(' · ');
  const hang = [
    ['Cơ sở · ca', w ? `${r.cs} · ${r.ca || 'không theo ca'}` : '—', h ? `${h.cs || ''} · ${h.ten || ''}` : tm ? 'trả tiền mặt (ngoài HRM)' : '—'],
    ['Vào – Ra', w ? vr(w.in, w.out) : '—', h ? `${vr(h.vao, h.ra)}${thieu ? ` · ${thieu}` : ''}` : tm ? vr(tm.vao, tm.ra) : thieu || '—'],
    ['Giờ tính lương', lam ? `${h2(W.gio)} giờ` : '—', h ? `${h2(H.gio)} giờ` : tm ? `${h2(tm.gio)} giờ` : '—'],
    ['Lương theo giờ', W.luong != null ? vnd(W.luong) : '—', h && H.luong != null ? vnd(H.luong) : tm?.luong != null ? vnd(tm.luong) : '—'],
    ['Cộng', W.cong ? `${vnd(W.cong)}${lyDo(it('cong')) ? ` — ${lyDo(it('cong'))}` : ''}` : '—', H.cong ? `${vnd(H.cong)}${phH(false) ? ` — ${phH(false)}` : ''}` : '—'],
    ['Trừ', W.tru ? `${vnd(W.tru)}${lyDo(it('tru')) ? ` — ${lyDo(it('tru'))}` : ''}` : '—', H.tru ? `${vnd(H.tru)}${phH(true) ? ` — ${phH(true)}` : ''}` : '—'],
    [html`Phạt <span class="mo">(đi muộn / về sớm / quên chấm)</span>`, W.phat ? `${vnd(W.phat)}${lyDo(it('phat')) ? ` — ${lyDo(it('phat'))}` : ''}` : '—', H.phat ? `${vnd(H.phat)}${phatH ? ` — ${phatH}` : ''}` : '—'],
    [html`Tiền ăn thông ca <span class="mo">(HRM: phụ cấp ca)</span>`, W.tc ? vnd(W.tc) : tc.nguon === 'hrm' && tc.tien ? `${vnd(tc.tien)} (HRM tự cộng)` : '—', H.tc ? `${vnd(H.tc)} (phụ cấp ca)` : '—'],
    [html`Thực nhận <span class="mo">(chưa gồm tiền ăn thông ca)</span>`, html`<strong>${t.web != null ? vnd(t.web) : '—'}</strong>`, html`<strong>${t.hrm != null ? vnd(t.hrm) : '—'}${may ? ` → máy sẽ: ${may}` : ''}</strong>`]];
  const tay = (r.items || []).filter((i) => i.tay);
  return html`<div class="bln-ct-h"><strong>Chi tiết ${r.code} – ${r.name}</strong> <span class="mo">· ${r.cs}${r.ca ? ` · Ca ${r.ca}` : ''} · ${dm(r.d || o.d || '')}</span></div>
    <table><tr><th>Mục</th><th>Web</th><th class="h">HRM</th></tr>${hang.map(([m, a, b]) => html`<tr><td>${m}</td><td>${a}</td><td class="h">${b}</td></tr>`)}</table>
    <div class="bln-ctl">${nhanChu(r).length || r.maWeb ? html`<div>Nhãn: ${r.maWeb ? html`<span data-maweb="${r.maWeb}">mã web ${r.maWeb}</span>${nhanChu(r).length ? ' · ' : ''}` : ''}${nhanChu(r).join(' · ')}</div>` : ''}
      ${tay.map((i) => { const id = String(i.k).replace(/^kt:/, ''), cg = i.cot === 'cong';
        return html`<div data-ktdong="${id}">Phiếu ${cg ? 'cộng' : 'trừ'} web nhập tay <strong>${vnd(i.tien)}đ</strong>${i.lyDo ? ` · ${i.lyDo}` : ''} · ${i.trang === 'co' ? html`<span class="grn">✓ HRM đã có phiếu</span>` : html`<span class="vang">HRM chưa có phiếu</span>`}${o.khoaT ? ''
          : html` ${i.trang === 'co' ? '' : html`<button type="button" class="bln-nut ht" data-ktsua="${id}">Sửa</button>`}<button type="button" class="bln-nut" data-ktxoa="${id}">Xoá</button>`}</div>`; })}
      ${(r.hrm?.phieuDs || []).map((p) => html`<div data-phieu="${r.code}">Phiếu ${p.tru ? 'trừ' : 'cộng'} HRM <strong>${vnd(p.tien)}đ</strong>${p.ten ? ` · "${p.ten}"` : ''}${p.ghi ? ` · ghi chú trên HRM: ${p.ghi}` : ''} · ${p.khop
        ? html`<span class="grn">✓ ${p.khop}</span>` : html`<span class="mo">web không có khoản tương ứng</span>`}</div>`)}
      ${r.e && r.cs && !o.khoaT ? html`<div><button type="button" class="bln-them" data-ktthem="${r.e}" data-ktd="${r.d}" data-ktcs="${r.cs}" title="Thêm phiếu cộng / trừ nhập tay của web cho người này">+ phiếu</button></div>` : ''}
      ${r.hrm?.ct ? html`<div>${ctHrm(r.hrm)}</div>` : ''}</div>`;
};

// ---- một cơ sở trong một khối ca: dòng người (ô Cơ sở gộp dọc), cơ sở trống "không có ai ca này", cơ sở khớp hết gập còn một dòng có tổng giờ / tiền (bấm Mở)
// ô Cơ sở: tên + "Định biên n · có m" (thiếu chữ đỏ, thừa chữ cam) + dòng nhỏ HRM · trả ngoài · thử việc… (anh Tiến 22/12: "ghi rõ định biên các cơ sở", chọn "Ghi số ở từng ô cơ sở");
// thừa / thiếu: dòng "thiếu n" / "thừa n" + nút Đồng ý, đã đồng ý thì "· đã đồng ý" + Hoàn tác; số người web ghi để ở chữ hiện khi rê chuột
const csNho = (c, o) => { const x = c.db, web = new Set(c.rows.filter((r) => r.kieu === 'lam').map((r) => Number(r.e) || r.code)).size;
  if (!x) return web ? html`<div class="bln-csx">web ${web} người</div>` : '';
  const phan = [`HRM ${x.hrm}`, x.tm ? `trả ngoài ${x.tm}` : '', x.tv ? `thử việc ${x.tv}` : '', x.nv ? `nghỉ việc ${x.nv}` : '', x.ch ? `chờ file ${x.ch}` : ''].filter(Boolean).join(' · ');
  const mau = x.ok ? '' : x.st === 'thieu' ? 'do' : x.st === 'thua' ? 'cam' : '', lech = x.st === 'thieu' ? `thiếu ${-x.diff}` : x.st === 'thua' ? `thừa ${x.diff}` : '';
  return html`<div class="bln-csx" data-db="${x.st}" title="web ghi ${web} người"><div class="db1 ${mau}">${x.need == null ? `${x.have} người · chưa đặt định biên` : `Định biên ${x.need} · có ${x.have}`}</div><div class="db2">${phan}</div>${!lech ? ''
    : x.ok ? html`<div><span class="ok">${lech} · đã đồng ý</span>${o.khoa ? '' : html` ${nutHoan({ k: x.k })}`}</div>`
    : html`<div class="${mau}">${lech}</div>${x.xl && !o.khoa ? html`<div class="bln-rs">${x.xl.nut.map(nutChon)}</div>` : ''}`}</div>`; };
const tongCs = (rows) => { let gw = 0, gh = 0, lw = 0, lh = 0, ft = 0, coLw = false, coLh = false;
  for (const r of rows) { const t = tienDong(r); if (r.kieu === 'lam') gw += Number(r.web?.gio) || 0; const h = r.hrm && !r.hrm.khongCa ? r.hrm : null; gh += Number(h ? h.gio : r.tienMat?.gio) || 0;
    if (r.nhan?.includes('ft')) { ft += 1; continue; }   // lương tháng: không cộng vào tiền web / HRM (anh Tiến 29/12/2026)
    if (t.web != null) { lw += t.web; coLw = true; } if (t.hrm != null) { lh += t.hrm; coLh = true; } }
  return { gw, gh, lw: coLw ? lw : null, lh: coLh ? lh : null, ft }; };
const csHtml = (b, c0, o) => {
  const c = c0.gap && o.sau && c0.rows.some((r) => o.sau.by.has(o.dong.get(r))) ? { ...c0, gap: false } : c0;   // cơ sở có dòng HRM đổi sau chốt: không gập "khớp hết"
  const can = o.loc === 'can', key = `${b.ca}|${c.cs}`, dbCan = !!(c.db?.xl && !c.db.ok);
  const idx = c.rows.map((_, i) => i).filter((i) => !can || laCan(c.xl[i]));
  if (can && !idx.length && !dbCan) return '';
  const csO = (n) => html`<td class="t bln-csn" rowspan="${n}"><b>${c.cs}</b>${csNho(c, o)}${!can && c.gap && o.moCs.has(key) ? html`<div><button type="button" class="bln-lk" data-gapcs="${key}">Gập</button></div>` : ''}</td>`;
  if (c.trong) return html`<tr class="bln-trong" data-cs="${c.cs}">${csO(1)}<td class="t ${c.db?.st === 'thieu' && !c.db.ok ? 'red' : ''}" colspan="7">không có ai ca này</td></tr>`;
  if (!can && c.gap && !o.moCs.has(key)) { const s = tongCs(c.rows), n = new Set(c.rows.map((r) => Number(r.e) || r.code)).size;
    return html`<tr class="bln-gap" data-cs="${c.cs}">${csO(1)}<td class="t">${n} người · <span class="ok">khớp hết</span>${s.ft ? ` (${s.ft} lương tháng)` : ''} <button type="button" class="bln-lk" data-mocs="${key}">Mở</button></td>
      <td>${h2(s.gw)} / ${h2(s.gh)}</td><td>${s.lw != null ? vnd(s.lw) : ''}</td><td>${s.lh != null ? vnd(s.lh) : ''}</td><td></td><td></td><td class="t bln-xl"><span class="ok">✓ Khớp</span></td></tr>`; }
  if (!idx.length) return html`<tr class="bln-trong" data-cs="${c.cs}">${csO(1)}<td class="t" colspan="7">không có dòng cần xử lý</td></tr>`;
  const n = idx.length + idx.filter((i) => o.moDong === o.dong.get(c.rows[i])).length;
  return html`${idx.map((i, j) => dongHtml(c.rows[i], c.xl[i], o, j ? '' : csO(n)))}`;
};
const dongHtml = (r, x, o, csO) => {
  const k = o.dong.get(r), mo = o.moDong === k, t = tienDong(r), gc = ghiChu(r), w = r.web, h = r.hrm && !r.hrm.khongCa ? r.hrm : null;
  const thieu = r.hrm && !r.hrm.khongCa ? chuThieu(r.hrm, r.kieu === 'lam') : '';
  const gHrm = h ? (thieu && !Number(h.gio) ? html`<strong>${thieu.toLowerCase()}</strong>` : h2(h.gio)) : r.tienMat ? h2(r.tienMat.gio) : '—';
  const gio = r.kieu === 'lam' ? html`${h2(w?.gio)} / ${gHrm}` : r.kieu === 'hrm' ? html`— / ${gHrm}` : '';
  return html`<tr class="bln-dong ${x.nhom}${mo ? ' mo' : ''}" data-dong="${k}" data-nv="${r.code}" data-nhom="${x.nhom}" data-cs="${r.cs}">${csO}<td class="t bln-ten"><span class="bln-nm">${r.code} – ${r.name}</span>${gc.chu
    ? html`<div class="bln-ghi${gc.do ? ' do' : ''}">${gc.chu}</div>` : ''}${nhanHtml(r, gc.chu || '')}</td><td class="t">${gio}</td><td>${tienWeb(t.web, r)}</td><td>${t.hrm == null ? html`<span class="mo">—</span>` : so0(t.hrm)}</td>
    <td class="bln-tc">${tcHtml(tienTc(r, o.rows))}</td><td>${chenhHtml(t.chenh)}</td><td class="bln-xl">${xlHtml(x, o.som?.khoa.has(k) ? { ...o, khoa: true } : o)}${somXl(k, x, o)}${sauXl(k, o)}</td></tr>${mo
    ? html`<tr class="bln-ctr" data-cs="${r.cs}"><td colspan="7"><div class="bln-ct">${ctHtml(r, x, o)}</div></td></tr>` : ''}`;
};
// ---- ngày đã chốt (phần việc 8 — bản thiết kế mục 8)
const LS_TEN = { chot: 'Chốt ngày', chot_lai: 'Chốt lại', chon: 'Đã chọn', bo_tich: 'Bỏ tích', may: 'Máy', kiem: 'Kiểm tra', doi: '🔴 HRM đổi', khop_lai: '✓ Khớp lại', so: 'HRM đổi số',
  mo: 'Mở lại ngày', thong_bao: 'Thông báo', tu_sua: 'Anh tự sửa trên HRM', sua_lai: 'Cho máy sửa lại', sua_som: 'Sửa trước khi chốt', mo_dong: 'Mở lại dòng' };
const LS_SO = ['doi', 'khop_lai', 'so'];   // dòng lịch sử mang số HRM của một dòng
const NHAN_SAU = { doi: 'HRM đổi sau chốt', dang_sua: 'Máy đang sửa lại', cho_anh: 'Chờ anh sửa trên HRM', khop: '✓ Đã về như lúc chốt' };
const MAY_LOI = 'Máy lỗi — xem mục Việc máy lỗi';   // dòng "máy đang sửa" mà việc máy đều lỗi (chiLoiMay — rà soát lần 6)
const XL_SAU = { doi: ['do', '🔴 HRM đổi sau chốt'], dang_sua: ['duong', '🔒 Máy đang sửa lại'], cho_anh: ['duong', '🔒 Chờ anh sửa trên HRM'], khop: ['ok', '✓ Khớp lại'] };
// tên một dòng (người · ca · cơ sở) theo khoá dòng: dòng đang có trên bảng; không có thì tách từ khoá (người|mã|cơ sở|ca|kiểu), mã lấy ở số lúc chốt
const tenDong = (dong, R, s = null) => { const g = String(dong || ''), r = R.get(g);
  if (r) return `${r.code} – ${r.name} · ${r.cs} · ${r.ca ? `Ca ${r.ca}` : 'không theo ca'}`;
  if (g.startsWith('db|')) { const [, ca, cs] = g.split('|'); return `định biên ${ca} ${cs}`; }
  const [e, ma, cs, ca] = g.split('#')[0].split('|'); return `${s?.ma || ma || e || '?'} · ${cs || ''} · ${ca && ca !== '-' ? `Ca ${ca}` : 'không theo ca'}`.trim(); };
const chuoi = (ds) => ds.map((y) => y.chu).join(' → ');
// ô Xử lý của dòng ở ngày đã chốt: nhãn sau chốt (đỏ / đang sửa / chờ anh / khớp lại · ngày) + "Lịch sử HRM ca này" (dòng có số HRM khác số lúc chốt)
const sauXl = (k, o) => { if (!o.sau) return '';
  const x = o.sau.by.get(k), lsd = lsDong(o.sau.ls, k, o.sau.so), kl = x?.ve ? [...o.sau.ls].reverse().find((l) => l.dong === k && l.loai === 'khop_lai') : null, n = XL_SAU[x?.trang];
  return html`${x && n ? html`<div class="${n[0]}">${n[1]}${kl ? ` · ${dm(kl.luc)}` : ''}</div>` : ''}${lsd.length ? html`<div><button type="button" class="bln-lk" data-lsdong="${k}">Lịch sử HRM ca này</button></div>${o.moLs.has(k)
    ? html`<div class="bln-lsd">${chuoi(lsd)}</div>` : ''}` : ''}`; };
// Kiểm tra (Chủ + Quản lý tổng) ở đầu Lịch sử sửa HRM như bản vẽ: máy còn việc → nút mờ "Máy đang làm k/N việc"; đã gửi yêu cầu → "Đã gửi — …"
const kiemHtml = (tt, o) => { if (o.khoaThang) return '';
  const m = tt.may || {}, tong = Number(m.tong) || 0, cho = Number(m.cho) || 0, xong = Number(m.xong) || 0, loi = Number(m.loi) || 0;
  // rà soát lần 5: còn việc lỗi thì không ghi ✓ xanh (máy không tự làm lại — xem mục Việc máy lỗi). Lần 6: đã đọc sổ thì chỉ việc lỗi anh phải làm (LOI_CAN) mới đỏ;
  //   việc lỗi dòng nay không cần (anh đã sửa tay trên HRM, HRM đã có…) ghi xám "không phải làm lại" — trước đỏ mãi vì việc đó không gỡ khỏi sổ được
  const can = o.doc && !o.doc.loi && o.loiC ? Math.min(loi, [...o.loiC.values()].filter((c) => LOI_CAN.has(c)).length) : loi, cu = loi - can;
  const may = cho > 0 ? `Máy đang làm ${tong - cho}/${tong} việc${can ? ` · ${can} việc lỗi` : ''}${cu ? ` · ${cu} việc lỗi không phải làm lại` : ''}` : can ? `Máy đã chạy xong ${xong}/${tong} việc · ${can} việc lỗi — xem mục "Việc máy lỗi"${cu ? ` (thêm ${cu} việc lỗi không phải làm lại)` : ''}`
    : cu ? `Máy đã chạy xong ${xong}/${tong} việc · ${cu} việc lỗi không phải làm lại` : tong ? `✓ Máy đã làm xong ${xong}/${tong} việc` : 'Không có việc máy';
  return html`<div class="bln-kiem-w" id="bln-kiem-w"><span class="st"><span class="${cho > 0 ? 'tim' : can ? 'do' : cu ? 'mo' : tong ? 'ok' : 'mo'}" id="bln-kiem-may">${may}</span>${tt.kiem_luc ? ` · kiểm tra gần nhất: file HRM ${luc(tt.kiem_luc)}` : ''}${tt.kiem_yc
    ? html` · <span class="duong" id="bln-kiem-da">Đã gửi — máy lấy số ở lượt kế tiếp (15 phút một lần)</span>` : ''}</span>
    <button type="button" class="btn sm secondary" id="bln-kiem" ${cho > 0 || tt.kiem_yc ? 'disabled' : ''} title="Máy lấy lại số HRM ở lượt kế tiếp rồi so với số lúc chốt">Kiểm tra</button></div>`; };
// việc máy lỗi của ngày: lý do + Thử lại (chỉ Chủ). Rà soát 31/12 lần 5: Thử lại chỉ khi việc còn cần và máy chủ cho làm (o.loiC — cachLoi 'thu', theo việc ngày
// đó nay còn muốn); việc khác (gỡ lịch đã gỡ một phần — máy chủ từ chối, việc dòng nay không cần, số đã khác…) ghi anh phải làm gì, không nút
// lần 6: tháng đã Chốt tháng → không nút, ghi phải Mở lại tháng trước; khung chỉ đỏ khi còn việc anh phải làm (LOI_CAN), đầu khung ghi số việc phải làm
const loiHtml = (sau, o) => { if (!sau.loi.length) return ''; const cOf = (m) => o.loiC?.get(String(m.id)) || 'thu', can = sau.loi.filter((m) => LOI_CAN.has(cOf(m))).length;
  return html`<div class="bln-khoi${can ? ' do' : ''}" id="bln-mayloi" data-can="${can}"><h3>Việc máy lỗi (${sau.loi.length})${can < sau.loi.length ? ` · ${can ? `${can} việc anh phải làm` : 'không việc nào anh phải làm'}` : ''}</h3>${sau.loi.map((m) => { const c = cOf(m);
  return html`<div class="bln-sau-dong${LOI_CAN.has(c) ? ' do' : ''}" data-loiid="${m.id}" data-loicach="${c}">
  <div><strong>${tenViec(m)}</strong>${m.ten || m.ma ? ` · ${m.ten || m.ma}` : ''}${m.ca || m.cs ? ` · ${[m.ca, m.cs].filter(Boolean).join(' ')}` : ''}</div>
  <div class="tt">${m.trang === 'loi_xoa' ? 'Hoàn lại lỗi' : 'Lỗi'}: ${m.loi || 'không rõ'}</div>${c !== 'thu' || o.khoaThang ? html`<div class="${LOI_CAN.has(c) ? 'cam' : 'mo'}" data-loily="${c}">${chuLoi(c, m, { thang: o.khoaThang })}</div>`
  : o.chu ? html`<div class="bln-sau-nut"><button type="button" class="btn sm secondary" data-thulai="${m.id}">Thử lại</button></div>` : html`<div class="cam" data-loily="thu">Chủ bấm Thử lại</div>`}</div>`; })}</div>`; };   // Quản lý tổng: không nút — ghi ai bấm (rà soát lần 7)
// khối "HRM đổi sau chốt" theo bản vẽ: mỗi dòng một thẻ (tên · nhãn) + hai ô Lúc chốt → Bây giờ + nút; máy đang sửa lại / chờ anh sửa (Hoàn tác); đã về như lúc chốt (thẻ xanh, kèm lịch sử)
const doiHtml = (sau, o, R) => { if (!sau.dong.length) return '';
  const nut = (x) => { if (o.khoaThang) return ''; const v = sau.sua.get(x.dong) || [];
    if (x.trang === 'doi') return html`<div class="bln-sau-nut">${o.chu && v.length ? html`<button type="button" class="btn sm nau" data-sualai="${x.dong}">Cho máy sửa lại theo số đã chốt</button><span class="st-meta">— máy ${v.map((y) => tenViec(y, true)).join(' + ')}</span>` : ''}
      <button type="button" class="btn sm secondary" data-tusua="${x.dong}">Anh tự sửa trên HRM</button>${o.chu ? html`<button type="button" class="btn sm secondary" data-mongay="${x.dong}">Mở lại ngày</button>` : ''}<span class="st-meta">Máy không xoá công. Nếu web sai thì ${o.chu ? '' : 'Chủ '}Mở lại ngày.</span></div>`;
    return x.trang === 'cho_anh' && x.s?.tu_sua_luc ? html`<div class="bln-sau-nut"><button type="button" class="btn sm secondary" data-tusuabo="${x.dong}">Hoàn tác</button></div>` : ''; };
  return html`<div id="bln-doi" class="${sau.n ? '' : 'khong'}"><h3 class="bln-doi-h">HRM đổi sau chốt (${sau.n}) — số HRM khác số lúc chốt</h3>
    ${sau.dong.map((x) => { const lsd = lsDong(sau.ls, x.dong, x.s), c2 = chuDoi2(x);
      const ml = x.trang === 'dang_sua' && !!x.s && chiLoiMay(o.doc && !o.doc.loi ? o.doc.may : [], x.s);   // việc máy của dòng đều lỗi: "Máy lỗi", không "Máy đang sửa lại" (lần 6)
      return html`<div class="bln-sau-dong ${x.trang}${x.ve ? ' ve' : ''}" data-sau="${x.dong}" data-trang="${x.trang}"${ml ? html` data-mayloi="1"` : ''}><div class="dau"><strong>${tenDong(x.dong, R, x.s)}</strong><span class="bln-chip ${x.trang === 'doi' || ml ? 'do' : x.trang === 'khop' ? 'la' : 'xanh'} tt">${ml ? MAY_LOI : NHAN_SAU[x.trang] || x.trang}</span></div>
        ${x.trang !== 'khop' ? html`<div class="bln-hai"><div class="o"><small>Lúc chốt</small>${c2.luc || '—'}</div><span class="mt">→</span><div class="o"><small>Bây giờ</small>${c2.bay || '—'}</div></div>` : ''}${lsd.length
        ? html`<div class="bln-sau-ls">Lịch sử HRM ca này: ${chuoi(lsd)}</div>` : ''}${nut(x)}</div>`; })}</div>`; };
// Lịch sử sửa HRM của ngày: cũ → mới, không nút (Kiểm tra ở đầu mục, ngoài khung lịch sử)
const lsHtml = (sau, R, o) => html`<div class="bln-ls-h"><h3>Lịch sử sửa HRM · ${dm(o.d)}</h3>${kiemHtml(o.tt || {}, o)}</div>
  <details open id="bln-ls" class="bln-ls"><summary>Bấm Kiểm tra: máy lấy lại số HRM ở lượt kế tiếp (15 phút một lần) rồi so từng việc, kết quả ghi thêm vào đây · ${sau.ls.length} dòng · chỉ ghi thêm, không xoá, không sửa</summary>${sau.ls.length
  ? html`<ol>${sau.ls.map((x) => html`<li data-luc="${x.luc || ''}" data-loai="${x.loai || ''}"><span class="mo">${luc(x.luc)}</span><span><strong>${LS_TEN[x.loai] || x.loai}</strong>${x.dong ? ` · ${tenDong(x.dong, R)}` : ''}${x.ghi
    ? ` · ${x.ghi}` : ''}${['chot', 'chot_lai'].includes(x.loai) && x.boi_ten ? ` — ${x.boi_ten}` : ''}${LS_SO.includes(x.loai) && x.so ? ` (HRM ${tienHrm(x.so)})` : ''}</span></li>`)}</ol>`
  : html`<div class="st-meta">Chưa có dòng nào.</div>`}</details>`;
const sauHtml = (o, sau, R) => { const { doc } = o, chuaSo = !!doc && !doc.loi && !(doc.so || []).length;
  const ghi = !doc ? html`<div class="st-meta" id="bln-sau-nap">Đang đọc lịch sử của ngày…</div>`
    : doc.loi ? html`<div class="alert warn" id="bln-sau-loi">Chưa đọc được lịch sử của ngày (${doc.loi}) — anh tải lại trang.</div>`
    : chuaSo ? html`<div class="alert warn" id="bln-sau-chua">Chưa có số lúc chốt để so.</div>`
    : !o.coFile ? html`<div class="st-meta" id="bln-sau-file">Chưa có file HRM đủ phần tiền — chưa so được số HRM bây giờ với số lúc chốt.</div>` : '';
  return html`<div id="bln-sauchot" class="bln-sauchot">${ghi}${sau && !doc?.loi ? html`${loiHtml(sau, o)}${doiHtml(sau, o, R)}${o.khoaThang ? '' : html`<div class="st-meta">Ngày đang khoá nên không có nút "nhận số HRM mới". Muốn đổi số đã chốt thì Mở lại ngày (chỉ Chủ).</div>`}${lsHtml(sau, R, o)}`
    : doc && !doc.loi ? '' : kiemHtml(o.tt || {}, o)}</div>`; };

const COL8 = [9, 22, 10, 8, 8.5, 9, 7.5, 26];   // % bề ngang: Cơ sở · Nhân viên · Giờ · Lương web · HRM thực nhận · Tiền ăn thông ca · Chênh · Xử lý
const khoiHtml = (b, o) => {
  const d = b.dau, ten = TEN_KHOI[b.ca] || b.ca;
  // chip "N máy sẽ sửa" (lần 6): đã đọc sổ thì cộng số việc máy sẽ làm của từng dòng trong ca (mayDem().dong) — khớp số ở đầu ngày; chưa đọc thì như cũ (ô tím đang tích)
  //   tháng đã Chốt tháng (rà soát lần 7): không đếm — không Chốt ngày được nên máy không làm việc nào (trước lùi về số ô tím / việc đã chọn)
  const nMay = o.khoaT ? 0 : o.mayD ? b.cs.reduce((a, c) => a + c.rows.reduce((x, r) => x + (o.mayD.get(String(o.dong.get(r))) || 0), 0), 0) : d.may;
  if (b.ca === 'LLB' && !o.moCs.has('LLB|*')) return html`<section class="bln-ca" data-ca="${b.ca}"><div class="bln-ca-dau"><strong>${ten}</strong><span>${d.nguoi} người · HRM ${vnd(d.hrm)} · chỉ xem, không so</span><button type="button" class="bln-lk r" data-mocs="LLB|*">Mở</button></div></section>`;
  const than = b.cs.map((c) => csHtml(b, c, o));
  return html`<section class="bln-ca" data-ca="${b.ca}"><div class="bln-ca-dau"><strong>${ten}</strong><span>${d.nguoi} người · Web ${vnd(d.web)} | HRM ${vnd(d.hrm)}${d.chenh
    ? html` · chênh <b class="${d.chenh < 0 ? 'am' : 'duong'}">${dau(d.chenh)}</b>` : ''}${d.ftNguoi ? html` · <span class="mo">lương tháng ${d.ftNguoi} người${d.ftHrm ? ` · HRM ${vnd(d.ftHrm)}` : ''} (không so)</span>` : ''}</span>${d.chon ? html`<span class="bln-chip cam">${d.chon} cần chọn</span>` : ''}${nMay ? html`<span class="bln-chip tim">${nMay} máy sẽ sửa</span>` : ''}${!d.chon && !nMay
    ? html`<span class="mo">không có chỗ phải chọn</span>` : ''}${b.ca === 'LLB' ? html`<button type="button" class="bln-lk r" data-gapcs="LLB|*">Gập</button>` : ''}</div>
    <div class="bln-cuon"><table class="bln-t8"><colgroup>${COL8.map((x) => html`<col style="width:${x}%">`)}</colgroup><thead><tr><th class="t">Cơ sở</th><th class="t">Nhân viên</th><th class="t">Giờ web / HRM</th><th>Lương web</th><th>HRM thực nhận</th><th>Tiền ăn thông ca</th><th>Chênh</th><th class="t">Xử lý</th></tr></thead>
    <tbody>${than.some((x) => x) ? than : html`<tr class="bln-het"><td class="t mo" colspan="8">Không có chỗ cần xử lý ở khối này.</td></tr>`}</tbody></table></div></section>`;
};

// đầu trang ngày theo bản vẽ: ‹ ngày trước · Thứ … dd/mm · ngày sau › · nhãn trạng thái; bên phải: còn mấy chỗ chọn / mấy việc máy, hoặc Mở lại ngày
const THU_HOA = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const MAU_TRANG = { can_xu_ly: 'cam', san_sang: 'xanh', da_chot: 'tim', khop: 'la', doi: 'do', cho_duyet: 'xam' };
const thanhHtml = (o, t, nNguoi) => {
  const { d, tt = {}, chu, khoaThang, ds = [], fileLuc = '' } = o, i = ds.indexOf(d), truoc = ds[i - 1], sau = ds[i + 1];
  const chon = ['can_xu_ly', 'san_sang'].includes(t.trang) && !tt.chot;
  const meta = tt.chot ? `Đã chốt lúc ${luc(tt.chot.luc)} bởi ${tt.chot.boi || '?'} · khoá cứng${fileLuc ? ` · so với file ${fileLuc}` : ''}`
    : `${chon ? '' : `${t.vi} · `}${fileLuc ? `so với file HRM lấy ${fileLuc} · ` : ''}${nNguoi} người`;
  return html`<div id="bln-thanh" class="bln-thanh ${t.trang}"><div class="bln-th-l"><div class="bln-th-1"><button type="button" class="bln-lk" id="bln-truoc" ${truoc ? '' : 'disabled'}>‹ ${truoc ? dm(truoc) : ''}</button>
      <span class="bln-th-ngay">${THU_HOA[new Date(`${d}T00:00:00Z`).getUTCDay()]} ${dm(d)}</span><button type="button" class="bln-lk" id="bln-sau" ${sau ? '' : 'disabled'}>${sau ? dm(sau) : ''} ›</button>
      <span class="bln-chip ${MAU_TRANG[t.trang] || 'xam'}">${t.vi}</span></div>
    <div class="bln-th-meta">${meta}</div>${tt.mo && !tt.chot ? html`<div class="bln-th-meta">Mở lại lúc ${luc(tt.mo.luc)} bởi ${tt.mo.boi || '?'}: ${tt.mo.ly_do || ''}</div>` : ''}${khoaThang
    ? html`<div class="bln-th-meta">Tháng đã Chốt tháng — không chốt / mở lại ngày được nữa.</div>` : ''}</div>
    <div class="bln-th-r">${chon ? html`${t.n.chon ? html`<span class="cam">Còn ${t.n.chon} chỗ chưa chọn cách xử lý</span>` : ''}${t.n.nh ? html`<span class="cam">Còn ${t.n.nh} ca nghỉ hẳn chưa chọn tiền</span>` : ''}${t.n.chon || t.n.nh ? '' : html`<span class="ok">Đã chọn hết</span>`}${khoaThang ? '' : html`<span class="tim">${o.M?.may ?? t.n.may} việc máy sẽ làm trên HRM sau khi chốt</span>`}${o.M?.loi
      ? html`<span class="do" id="bln-th-loi">${o.M.loi} việc máy lỗi — máy không tự làm lại (cách làm: mục Việc máy lỗi, ngay trên nút Chốt ngày)</span>` : ''}`
      : tt.chot && chu && !khoaThang ? html`<button type="button" class="btn sm secondary" id="bln-mo">Mở lại ngày</button>` : ''}</div></div>`;
};
// dòng Cộng cả ngày theo bản vẽ: tổng · phần tự theo HRM / đang chờ · tiền ăn thông ca (riêng) · theo cơ sở + Lela Box chỉ xem
const congHtml = (C) => html`<div class="bln-cong" id="bln-cong"><div><strong>Cộng cả ngày (lương giờ, không tính Lela Box)</strong> &nbsp; ${C.nguoi} người · Web ${vnd(C.web)} | HRM ${vnd(C.hrm)}${C.chenh ? html` · chênh <b>${chenhHtml(C.chenh)}</b>` : ''}</div>
  ${C.ftNguoi ? html`<div class="mo">Lương tháng (không so, không tính vào chênh): ${C.ftNguoi} người · HRM ${vnd(C.ftHrm)}</div>` : ''}
  ${C.theoHrmTien || C.choTien || C.theoHrm || C.choXuLy ? html`<div>gồm ${[C.theoHrm ? `${C.theoHrmTien ? dau(C.theoHrmTien) : '0'} đã tự theo HRM (đủ vào / ra)` : '', C.choXuLy || C.choTien ? html`<span class="cam">${C.choTien ? dau(C.choTien) : '0'} đang chờ ở cột Xử lý</span>` : ''].filter(Boolean).map((x, i) => html`${i ? ' và ' : ''}${x}`)}</div>` : ''}
  ${C.tcHrm || C.tcPhieu ? html`<div>Tiền ăn thông ca ${vnd(C.tcHrm + C.tcPhieu)}: HRM tự cộng ${vnd(C.tcHrm)} · phiếu cộng ${vnd(C.tcPhieu)} máy lập (riêng, không tính vào chênh)</div>` : ''}
  <div>Theo cơ sở cả ngày: ${C.cs.map((c, i) => html`${i ? ' · ' : ''}<strong>${c.cs}</strong> ${vnd(c.web)} | ${vnd(c.hrm)}${c.chenh ? html` (${chenhHtml(c.chenh)})` : ''}`)}${C.llbNguoi ? ` · Lela Box HRM ${vnd(C.llb)} (chỉ xem)` : ''}</div></div>`;
// Lịch sử sửa HRM của ngày CHƯA chốt (chỉ có khi Chủ đã bấm "Sửa các dòng đã chọn"): chỉ ghi thêm, như lịch sử ngày đã chốt
const lsSomHtml = (doc, R, d) => { const ls = lsNgay(doc?.ls || []); if (!ls.length) return '';
  // anh Tiến 28/12/2026 ("gộp chung bảng"): mỗi việc máy MỘT dòng — giao lúc · máy làm lúc · kết quả; dòng lịch sử riêng từng việc (giao / máy làm) không lặp lại ở dưới
  const may = (doc?.may || []).filter((s) => s.trang !== 'lam_lai'), khac = ls.filter((x) => !(x.dong && ['sua_som', 'may'].includes(x.loai)));
  const kq = (s) => { const st = ttSo({ ...s, d: s.ngay }); return s.trang === 'cho' ? ['cho', 'Chờ máy làm'] : s.trang === 'huy' ? ['', 'Đã huỷ (mở lại dòng)'] : [st[0], ['da_lam', 'da_thay'].includes(s.trang) ? `✓ xong${s.trang === 'da_thay' ? ' · đã thấy trên HRM' : ''}${s.co_san && s.loi ? ` (${s.loi})` : ''}` : st[1]]; };
  return html`<div id="bln-ls-som" class="bln-ls"><div class="st-meta" style="margin:8px 0 4px">Lịch sử sửa HRM · ${dm(d)} (ngày chưa chốt) · ${may.length} việc máy · chỉ ghi thêm, không xoá</div>${may.length
    ? html`<div style="overflow-x:auto"><table class="bln-vm" id="bln-vm"><thead><tr><th class="t">Nhân viên</th><th class="t">Cơ sở · Ca</th><th class="t">Việc máy</th><th>Tiền</th><th>Giao lúc</th><th>Máy làm lúc</th><th class="t">Kết quả</th></tr></thead><tbody>${may.map((s) => { const k = kq(s);
        return html`<tr data-viec="${s.id}" data-trang="${s.trang}"><td class="t">${s.ma || ''} – ${s.ten || ''}</td><td class="t">${s.cs || ''}${s.ca ? ` · ${s.ca}` : ''}</td><td class="t">${tenViec({ ...s, d: s.ngay })}</td><td>${vnd(s.tien)}</td><td>${s.dong_y_luc ? luc(s.dong_y_luc) : '—'}</td><td>${s.lam_luc || s.xoa_luc ? luc(s.lam_luc || s.xoa_luc) : '—'}</td><td class="t"><span class="bln-so ${k[0]}" style="margin-left:0;display:inline">${k[1]}</span></td></tr>`; })}</tbody></table></div>` : ''}${khac.length
    ? html`<ol>${khac.map((x) => html`<li data-loai="${x.loai || ''}"><span class="mo">${luc(x.luc)}</span><span><strong>${LS_TEN[x.loai] || x.loai}</strong>${x.dong ? ` · ${tenDong(x.dong, R)}` : ''}${x.ghi ? ` · ${x.ghi}` : ''}</span></li>`)}</ol>` : ''}</div>`; };
// nút "Sửa các dòng đã chọn" (chỉ Chủ): sáng khi ngày đã qua, Quản lý tổng duyệt hết buổi, file HRM đã mới (trạng thái Cần xử lý / Sẵn sàng) và có dòng mời
// som = suaSom(): ds = dòng mời · xung = dòng sổ còn việc cũ cùng khoá khác nội dung (rà soát 31/12: chỉ báo số dòng — để Chốt ngày; máy đã nhận việc cũ chưa làm
//      ở dòng CÒN KHOÁ thì Mở lại dòng để huỷ — dòng không khoá không có nút đó, để Chốt ngày: rà soát lần 4). docCho = ngày có việc trong sổ máy mà sổ chưa đọc xong ('dang') / đọc lỗi ('loi'): chưa đếm (đếm lúc đó sẽ mời nhầm dòng có việc cũ),
//      nút vẫn bấm được — bấm thì web đọc lại sổ rồi mới mở hộp (rà soát 31/12 lần 3).
const somThanh = ({ d, khoaThang, chu }, t, { ds: som, xung }, docCho = '') => { if (!chu || khoaThang) return '';
  const n = docCho ? 0 : som.length, nv = som.reduce((a, x) => a + x.viec.length, 0), duoc = ['can_xu_ly', 'san_sang'].includes(t.trang) && (n > 0 || !!docCho);
  const sap = docCho ? 0 : xung.filter((y) => y.ly === SUA_SOM_XUNG_SAP).length, chot = docCho ? 0 : xung.length - sap;
  return html`<div class="bln-chot-thanh bln-som-thanh" id="bln-som-w"><div><h3>Sửa các dòng đã chọn · ${dm(d)}</h3>
    <div>${docCho ? html`<span class="${docCho === 'loi' ? 'cam' : 'mo'}" id="bln-som-doc">${docCho === 'loi' ? 'Chưa đọc được sổ máy của ngày — bấm nút, web đọc lại sổ rồi mới mở hộp' : 'Đang đọc sổ máy của ngày…'}</span>`
      : n ? html`<span class="tim">${n} dòng đã chọn xong có ${nv} việc máy làm được ngay</span>` : html`<span class="mo">Chưa có dòng nào đã chọn xong mà có việc cho máy</span>`}${chot || sap ? html` · <span class="cam" id="bln-som-xung">${chot
      ? `${chot} dòng để Chốt ngày: sổ máy còn việc cũ khác cách chọn / số bây giờ` : ''}${chot && sap ? ' · ' : ''}${sap ? `${sap} dòng máy đã nhận việc cũ khác số (chưa làm) — bấm Mở lại dòng để huỷ việc cũ` : ''}</span>` : ''}</div>
    <div class="st-meta">Không cần chờ Chốt ngày: anh chọn dòng anh chắc, máy sửa HRM cho đúng những dòng đó ở lượt máy kế tiếp (15 phút một lần). Dòng chưa chắc để nguyên. Dòng máy đã nhận việc thì khoá, muốn đổi bấm <strong>Mở lại dòng</strong>.</div></div>
    <button type="button" class="btn tim-btn" id="bln-suasom" ${duoc ? '' : 'disabled'}>Sửa các dòng đã chọn${n ? ` (${n})` : ''}</button></div>`; };
// ---- việc máy lỗi của ngày CHƯA chốt (rà soát lần 6), ngay trên nút Chốt ngày: mọi việc lỗi trong sổ + anh phải làm gì (L = loiNgay). Trước chỉ dòng khoá
//      (somXl) mới ghi — việc lỗi của dòng không khoá (Chốt ngày lần trước rồi Mở lại ngày / Mở lại dòng, việc anh chọn: Máy gỡ lịch, Máy bù cả ca) không ghi ở đâu,
//      mà thanh đầu ngày + hộp hỏi Chốt ngày lại bảo xem cột Xử lý. o.khoaD = dòng còn khoá (Sửa các dòng đã chọn) mà còn là dòng trên bảng (rà soát lần 7: khoá dòng đổi sau
//      khi gửi máy — ca đổi — thì không có nút ở dòng nào) — nút "Thử lại việc lỗi" ở dòng đó (somXl)
const hoaL = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const loiMoHtml = (L, o) => { if (!L.length) return ''; const can = L.filter((y) => LOI_CAN.has(y.cach)).length;
  const lam = ({ s, cach: c }) => { const khoaD = s.trang === 'loi' && s.som && o.khoaD?.has(String(s.dong));   // việc lỗi của dòng khoá: nút Thử lại việc lỗi ở dòng
    return c !== 'thu' || o.khoaThang ? chuLoi(c, s, { thang: o.khoaThang, chua: !khoaD })
    : khoaD ? `${o.chu ? 'bấm' : 'Chủ bấm'} "Thử lại việc lỗi" ở dòng khoá (cột Xử lý)`
    : 'Chốt ngày để nguyên việc này — sau khi Chốt ngày: Chủ bấm Thử lại ở mục "Việc máy lỗi" của ngày'; };
  return html`<div class="bln-khoi${can ? ' do' : ''}" id="bln-mayloi-mo" data-can="${can}"><h3>Việc máy lỗi (${L.length})${can < L.length ? ` · ${can ? `${can} việc anh phải làm` : 'không việc nào anh phải làm'}` : ''} — máy không tự làm lại</h3>${L.map((y) => html`<div class="bln-sau-dong${LOI_CAN.has(y.cach) ? ' do' : ''}" data-loiid="${y.s.id}" data-loicach="${y.cach}">
    <div><strong>${tenViec(y.s)}</strong>${y.s.ten || y.s.ma ? ` · ${y.s.ten || y.s.ma}` : ''}${y.s.ca || y.s.cs ? ` · ${[y.s.ca, y.s.cs].filter(Boolean).join(' ')}` : ''}</div>
    <div class="tt">${y.s.trang === 'loi_xoa' ? 'Hoàn lại lỗi' : 'Lỗi'}: ${y.s.loi || 'không rõ'}</div><div class="${LOI_CAN.has(y.cach) ? 'cam' : 'mo'}" data-loily="${y.cach}">${hoaL(lam(y))}</div></div>`)}</div>`; };
// rà soát lần 5: số việc máy theo sổ máy của ngày (M = mayDem — không đếm việc máy đã làm / đã nhận sớm / lỗi; việc lỗi ghi riêng); sổ chưa đọc thì như cũ (t.n.may)
const chotThanh = ({ d, khoaThang, M = null }, t) => html`<div class="bln-chot-thanh" id="bln-chot-w"><div><h3>Chốt ngày ${dm(d)}</h3>
  <div>${t.trang === 'can_xu_ly' ? html`${t.n.chon ? html`<span class="cam">Còn ${t.n.chon} chỗ chưa chọn cách xử lý</span>` : ''}${t.n.chon && t.n.nh ? ' · ' : ''}${t.n.nh ? html`<span class="cam" id="bln-chot-nh">Còn ${t.n.nh} ca nghỉ hẳn chưa chọn tiền (khung Nghỉ hẳn ở đầu ngày)</span>` : ''}` : t.trang === 'san_sang' ? html`<span class="ok">Đã chọn hết</span>` : html`<span class="mo">${t.vi}</span>`} · ${khoaThang ? html`<span class="mo" id="bln-chot-khoat">tháng đã Chốt tháng — máy không làm việc nào</span>` : html`<span class="tim">${M?.may ?? t.n.may} việc máy sẽ làm trên HRM sau khi chốt</span>`}${M?.loi
    ? html` · <span class="do" id="bln-chot-mayloi">${M.loi} việc máy lỗi — máy không tự làm lại (Chốt ngày để nguyên; cách làm ở mục Việc máy lỗi ngay trên)</span>` : ''}</div>
  <div class="st-meta">Chốt xong: máy làm các việc tím đã tích ở lượt máy kế tiếp (15 phút một lần) · mọi việc ghi vào <strong>Lịch sử sửa HRM</strong> của ngày · máy làm xong có nút <strong>Kiểm tra</strong>.</div></div>
  <button type="button" class="btn nau" id="bln-chot" ${t.trang === 'san_sang' && !khoaThang ? '' : 'disabled'}>Chốt ngày ${dm(d)}</button></div>`;
// ---- ca Nghỉ hẳn của ngày (anh Tiến 30/12/2026): duyệt "Nghỉ hẳn" ở Duyệt theo buổi chỉ cho người đó Ngừng làm — không phạt, không trừ; tiền ca đó Chủ chọn ở đây:
//      Phạt 200.000đ · Trừ cả ca (đủ giờ lịch của ca) · Không trừ. FULL TIME nằm ở hai phiếu = MỘT ca, chọn một lần (anh chốt "Một ca, tính một lần").
//      o.ctx.nh = phần tử app_cv_nghi_han_ds của ngày; o.nhDoi = Set id ca Chủ đang bấm Đổi. Quản lý tổng chỉ xem ("Chờ Chủ chọn"); ngày / tháng đã chốt chỉ xem.
//      Còn ca chưa chọn thì ngày Cần xử lý, nút Chốt ngày tắt (trangNgay đếm n.nh; máy chủ cũng chặn Chốt ngày).
//      Thẻ Theo loại việc (nhóm Nghỉ & x2) vẽ lại đúng khung này cho từng ngày: o.nhId = id riêng của khung, o.gon = bỏ đoạn giải thích (đã ghi ở đầu nhóm).
const NH_CHON = { phat: 'Phạt 200.000đ', tru: 'Trừ cả ca', khong: 'Không trừ' };
const caNh = (x) => { const c = String(x.ca || x.shift || ''), p = (x.parts || []).map((y) => y.shift).filter(Boolean);
  return `${/^(ca\b|full time)/i.test(c) ? c : `Ca ${c}`}${x.ft && p.length > 1 ? ` (${p.join(' + ')})` : ''}`; };
const chonNh = (x, k) => (k === 'tru' ? `${NH_CHON.tru} (${h2(x.gio)} giờ)` : NH_CHON[k] || k);
export const nhHtml = (o) => { const L = Array.isArray(o.ctx?.nh) ? o.ctx.nh : []; if (!L.length) return '';
  const khoa = !!o.tt?.chot || !!o.khoaThang, con = L.filter((x) => !x.nh_chon).length;
  return html`<div class="bln-nh${con ? '' : ' xong'}" id="${o.nhId || 'bln-nh'}" data-con="${con}"><h3>Nghỉ hẳn — Chủ chọn tiền ca này${con ? ` · còn ${con} ca chưa chọn` : ' · đã chọn hết'}</h3>
    ${o.gon ? '' : html`<div class="st-meta">Duyệt "Nghỉ hẳn" ở Duyệt theo buổi đã cho người này Ngừng làm từ ngày của ca, chưa phạt, chưa trừ. Chủ chọn một cách cho cả ca: <b>Phạt 200.000đ</b> · <b>Trừ cả ca</b> (trừ đủ giờ lịch của ca) · <b>Không trừ</b>. Ca FULL TIME nằm ở hai phiếu vẫn là một ca, tính một lần. Còn ca chưa chọn thì chưa Chốt ngày được.</div>`}
    ${L.map((x) => { const doi = !!o.nhDoi?.has(String(x.id)), sua = !!o.chu && !khoa && !!x.da_duyet && (!x.nh_chon || doi);
      return html`<div class="bln-nh-dong" data-nh="${x.id}" data-chon="${x.nh_chon || ''}"><div class="ten"><strong>${x.code} – ${x.name}</strong> · ${caNh(x)} ${x.branch || ''} · nghỉ hẳn${x.da_duyet ? ' (đã cho Ngừng làm)' : ''}</div>
        <div class="nut">${sua ? html`${['phat', 'tru', 'khong'].map((k) => html`<button type="button" class="btn sm${x.nh_chon === k ? '' : ' secondary'}" data-nhchon="${k}" data-nhid="${x.id}" aria-pressed="${x.nh_chon === k}">${chonNh(x, k)}</button>`)}${doi ? html`<button type="button" class="bln-lk" data-nhhuy="${x.id}">Huỷ</button>` : ''}`
          : x.nh_chon ? html`<span class="ok">✓ Đã chọn: ${chonNh(x, x.nh_chon)}</span>${o.chu && !khoa ? html`<button type="button" class="bln-lk" data-nhdoi="${x.id}">Đổi</button>` : ''}`
          : !x.da_duyet ? html`<span class="mo">Ca chưa duyệt xong ở Duyệt theo buổi</span>`
          : khoa ? html`<span class="cam">Chưa chọn — ${o.khoaThang ? 'tháng đã Chốt tháng' : 'ngày đã chốt, Chủ bấm Mở lại ngày để chọn'}</span>`
          : html`<span class="cam">Chờ Chủ chọn</span>`}</div></div>`; })}</div>`; };
// ---- thanh tiến độ máy sửa HRM của ngày (anh Tiến 28/12/2026 — tệp 364): số việc xong / tổng, số lỗi, máy hỏi việc lần cuối, lượt kế tiếp (máy hỏi 15 phút một lần).
//      doc.may = sổ máy của ngày, doc.may_hoi = lần cuối máy hỏi việc (giờ Việt Nam); nay = giờ Việt Nam bây giờ dạng số (Date.now() + 7 giờ). Chỉ để xem.
export const MAY_PHUT = 15;
const gioSo = (t) => { const m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d(:\d\d)?)/.exec(String(t || '')); return m ? Date.parse(`${m[1]}T${m[2]}Z`) : NaN; };
const hhmm = (ms) => new Date(ms).toISOString().slice(11, 16);
export function tienDo(doc, nay) {
  const may = (doc?.may || []).filter((s) => !['huy', 'lam_lai'].includes(s.trang)); if (!may.length) return null;
  const xong = may.filter((s) => ['da_lam', 'da_thay', 'da_hoan'].includes(s.trang)).length, loi = may.filter((s) => ['loi', 'loi_xoa'].includes(s.trang)).length, cho = may.length - xong - loi;
  const hoi = gioSo(doc.may_hoi), tre = Number.isFinite(hoi) ? Math.floor((nay - hoi) / 60000) : null, ke = Number.isFinite(hoi) ? hoi + MAY_PHUT * 60000 : null;
  const cuoi = may.map((s) => String(s.lam_luc || s.xoa_luc || '')).sort().pop() || '';
  const gio = !cho ? (cuoi ? `Máy làm việc cuối lúc ${luc(cuoi)}` : '')
    : tre == null ? 'Chưa thấy máy sửa HRM hỏi việc lần nào — kiểm tra máy ở quán đã mở Chrome và tiện ích HRM chưa'
    : tre > 2 * MAY_PHUT ? `Máy hỏi việc lần cuối ${luc(doc.may_hoi)} (đã ${tre} phút) — máy ở quán có thể đang tắt, anh kiểm tra Chrome và tiện ích HRM`
    : `Máy hỏi việc lần cuối ${hhmm(hoi)} · lượt kế tiếp khoảng ${hhmm(ke)}${ke > nay ? ` (còn ~${Math.max(1, Math.ceil((ke - nay) / 60000))} phút)` : ' (sắp chạy)'}`;
  return { tong: may.length, xong, loi, cho, pt: Math.round((xong / may.length) * 100), gio, canh: cho > 0 && (tre == null || tre > 2 * MAY_PHUT) };
}
export const tienDoHtml = (doc, nay, d) => { const t = doc && !doc.loi ? tienDo(doc, nay) : null; if (!t) return '';
  return html`<div id="bln-tiendo" class="bln-tiendo${t.cho ? '' : ' xong'}" data-cho="${t.cho}" data-xong="${t.xong}" data-tong="${t.tong}"><div class="td-1"><strong>${t.cho ? 'Máy đang sửa HRM' : t.loi ? 'Máy đã chạy xong, còn việc lỗi' : 'Máy đã sửa xong HRM'} · ngày ${dm(d)}</strong>
    <span>${t.xong} / ${t.tong} việc xong${t.loi ? html` · <span class="red">${t.loi} lỗi</span>` : ''}${t.cho ? ` · ${t.cho} đang chờ` : ''}</span></div>
    <div class="td-thanh"><i style="width:${t.pt}%"></i></div>${t.gio ? html`<div class="td-2${t.canh ? ' red' : ''}">${t.gio}${t.cho ? ' · trang tự cập nhật' : ''}</div>` : ''}</div>`; };
// chú thích đầu bảng (bản vẽ: đoạn chữ nhỏ dưới tiêu đề "Lương cả ngày")
const GIAI = html`<div class="bln-giai" id="bln-giai">Mỗi ca một khối (Sáng · Chiều · Tối), <b>trong ca luôn đủ 4 cơ sở</b> LHP · ĐK · HS · LL; cơ sở khớp hết thì gập (bấm Mở). <b>Cột Xử lý — chỗ phải làm nằm ngay ở dòng:</b>
  <span class="cam">cam</span> = anh chọn một cách, chọn xong web và HRM sẽ khớp (hiện ✓, có Hoàn tác) · <span class="tim">tím</span> = việc máy làm trên HRM sau khi chốt, tích sẵn, bỏ tích thì máy không làm ·
  <b>Theo HRM</b> (xám) = đủ check in và check out, lệch dưới 2 giờ, tự lấy lương HRM (HRM là chuẩn) · ✓ Khớp. <b>Cột Tiền ăn thông ca:</b> làm 2 ca cùng cơ sở "25.000 · HRM tự cộng"; làm 2 – 3 ca khác cơ sở "12.500 · phiếu cộng" ở dòng từng cơ sở,
  HRM chưa có thì cột Xử lý có tích "Máy lập phiếu thông ca"; không cộng vào Chênh. Chấm thiếu ghi rõ: <b>Thiếu check out</b> = có giờ vào, không có giờ ra · <b>Thiếu check in</b> = có giờ ra, không có giờ vào · <b>Thiếu chấm công</b> = cả ca không chấm.
  Dưới tên: lý do nghỉ, ai làm thay, làm hộ ai, có x2 không; <span class="do">bị phạt bỏ ca hoặc bị trừ x2 thì ghi chữ đỏ</span>. Lương web · HRM thực nhận · Chênh = lương theo giờ + cộng − trừ − phạt. Bấm một dòng mở chi tiết.</div>`;
// thẻ bên phải của ngày đã chốt (bản vẽ: "Ngày đã chốt khoá gì?")
const BEN = html`<aside class="bln-ben"><div class="the" id="bln-khoa-gi"><h3>Ngày đã chốt khoá gì?</h3><p>Ở mọi trang, không sửa được của ngày này: nhân sự ca, giờ vào / ra, nghỉ, làm hộ, x2, trừ, phạt, đổi cơ sở, Bù vào web, Thử việc, Duyệt giờ, Đồng ý thừa / thiếu, ghép trả tiền mặt.</p>
  <p class="mo">Vẫn sửa được: tiền đối soát ca, khoản ngoài ca cuối tháng. Máy vẫn sửa HRM theo số đã chốt.</p><p class="mo">Muốn sửa thì Chủ bấm <strong>Mở lại ngày</strong> (ghi lý do) — số lúc chốt vẫn giữ để so; sửa xong bấm Chốt ngày lại.</p></div></aside>`;

// ---- một ngày. o = { d, t (trangNgay của ngày), tt (mục ngày máy chủ), rows, ctx, loc: 'tat'|'can', moCs: Set 'ca|cơ sở' đã mở ('LLB|*' = khối Lela Box), moDong: khoá dòng đang mở chi tiết,
//      chu (Chủ), khoaThang (tháng đã Chốt tháng), doc (app_bln_ngay_doc của ngày đã chốt — sổ máy, số lúc chốt, lịch sử), ds (các ngày của tháng),
//      coFile (đã có file HRM đủ phần tiền — so được số sau chốt), moLs: Set khoá dòng đang mở "Lịch sử HRM ca này", fileLuc: giờ file HRM đang so,
//      nhDoi: Set id ca Nghỉ hẳn Chủ đang bấm Đổi — ca nghỉ hẳn của ngày lấy ở ctx.nh }
// ---- bảng "Lương cả ngày (đã khoá)" theo bản vẽ: Ca · Cơ sở · Nhân viên · Lúc chốt (HRM) · Bây giờ (HRM) · Số đã chốt · Trạng thái (+ Lịch sử HRM ca này);
//      dòng khớp không có lịch sử thì ẩn — "+ N dòng khớp đang ẩn (LHP 6 · ĐK 5 …) · Hiện" (o.hienKhop)
const COLK = [6, 14, 20, 11, 11, 11, 27];   // Cơ sở rộng hơn để ghi định biên (anh Tiến 22/12)
const CACH_KHOA = { duyet: 'anh chọn theo HRM', tu_sua: 'anh tự sửa trên HRM', giu_phat: 'giữ phạt HRM', go_lich: 'máy gỡ lịch', bu_ca: 'máy bù cả ca', bu_ca_p: 'máy bù cả ca, phạt quên', thua: 'đã đồng ý' };
const TRANG_KHOA = { doi: ['bln-chip do', 'Đổi sau chốt'], dang_sua: ['bln-chip tim', 'Máy đang sửa lại'], cho_anh: ['bln-chip cam', 'Chờ anh sửa trên HRM'] };
const CA3K = ['Sáng', 'Chiều', 'Tối'];
const bangKhoa = (N, ko, sau, hien) => {
  const L = new Map((sau?.list || []).map((x) => [x.dong, x])), V = new Map((sau?.dong || []).map((x) => [x.dong, x])), S = new Map((ko.sau?.so || []).map((x) => [x.dong, x]));
  const ls = ko.sau?.ls || [], an = new Map(), hang = [];
  let nAn = 0;
  // anh Tiến 22/12 "thêm định biên vào ngày đã chốt luôn": mỗi cơ sở của ca Sáng / Chiều / Tối luôn có ô cơ sở ghi định biên (như ngày chưa chốt, không nút);
  // cơ sở mà mọi dòng đang ẩn (khớp hết) còn một dòng gọn "n người · khớp hết (đang ẩn)", cơ sở không có ai ghi "không có ai ca này"
  for (const b of N) { let caDau = true; const ca3 = CA3K.includes(b.ca), caChu = { LLB: 'Lela Box', khoan: 'Khoản' }[b.ca] || b.ca;
    for (const c of b.cs) { let csDau = true, nHien = 0, nAnCs = 0; const csO = () => (ca3 ? html`<b>${c.cs}</b>${csNho(c, { khoa: true })}` : c.cs); c.rows.forEach((r, i) => {
    const k = ko.dong.get(r), x = L.get(k), v = V.get(k), sc = S.get(k), lsd = lsDong(ls, k, ko.sau?.so || []);
    const khop = !x || x.trang === 'khop';
    if (khop && !lsd.length && !v?.ve && !hien) { an.set(c.cs, (an.get(c.cs) || 0) + 1); nAn += 1; nAnCs += 1; return; }
    const kl = v?.ve ? [...ls].reverse().find((l) => l.dong === k && l.loai === 'khop_lai') : null, gc = ghiChu(r);
    const tk = x?.trang === 'dang_sua' && sc && chiLoiMay(ko.mayDs, sc) ? ['bln-chip do', MAY_LOI] : TRANG_KHOA[x?.trang];   // việc máy của dòng đều lỗi (lần 6)
    const cach = (sc?.viec || []).length ? 'máy đã sửa' : CACH_KHOA[sc?.cach] || '', td = tienDich(sc), mo = ko.moDong === k;
    hang.push(html`<tr class="bln-dong${mo ? ' mo' : ''}" data-dong="${k}" data-nv="${r.code}" data-ca="${b.ca}" data-trang="${x?.trang || ''}" data-cs="${r.cs}">
      <td class="ca">${caDau ? caChu : ''}</td><td class="cs">${csDau ? csO() : ''}</td>
      <td class="t bln-ten"><div class="bln-nm">${r.code} – ${r.name}</div>${gc.chu ? html`<div class="bln-ghi${gc.do ? ' do' : ''}">${gc.chu}</div>` : ''}</td>
      <td class="so">${x?.truoc ? tienHrm(x.truoc) : '—'}</td><td class="so${x?.trang === 'doi' ? ' do' : ''}">${x ? tienHrm(x.bay) : '—'}</td>
      <td class="so">${td == null ? '—' : tienHrm({ luong: td })}${r.tienMat ? ' · trả ngoài' : ''}</td>
      <td class="bln-xl">${tk ? html`<span class="${tk[0]}">${tk[1]}</span>` : v?.ve ? html`<span class="ok">✓ Khớp lại${kl ? ` · ${dm(kl.luc)}` : ''}</span>`
        : x ? html`<span class="ok">✓ Khớp</span>${cach ? html` <span class="mo">· ${cach}</span>` : ''}` : html`<span class="mo">chưa so được</span>`}${lsd.length
        ? html`<div class="bln-lsd"><b>Lịch sử HRM ca này</b>${lsd.map((y, j) => html`<div class="${j && x?.trang !== 'khop' ? 'do' : j ? 'ok' : ''}">${y.chu}</div>`)}</div>` : ''}</td></tr>
      ${mo ? html`<tr class="bln-ctr" data-cs="${r.cs}"><td colspan="7"><div class="bln-ct">${ctHtml(r, c.xl[i], ko)}</div></td></tr>` : ''}`);
    caDau = false; csDau = false; nHien += 1; });
    if (!nHien && ca3) { hang.push(html`<tr class="bln-csk" data-ca="${b.ca}" data-cs="${c.cs}"><td class="ca">${caDau ? caChu : ''}</td><td class="cs">${csO()}</td>
      <td class="t mo" colspan="5">${c.trong ? 'không có ai ca này' : `${nAnCs} người · khớp hết (đang ẩn)`}</td></tr>`); caDau = false; } } }
  return html`<div class="bln-cuon bln-kb"><table class="bln-t8"><colgroup>${COLK.map((w) => html`<col style="width:${w}%">`)}</colgroup><thead><tr><th class="t">Ca</th><th class="t">Cơ sở</th><th class="t">Nhân viên</th>
    <th>Lúc chốt (HRM)</th><th>Bây giờ (HRM)</th><th>Số đã chốt</th><th class="t">Trạng thái</th></tr></thead><tbody>${hang}</tbody></table></div>
    ${nAn ? html`<div class="bln-an" id="bln-an">+ ${nAn} dòng khớp đang ẩn (${[...an].map(([cs, n]) => `${cs} ${n}`).join(' · ')}) · <button type="button" class="bln-lk" id="bln-hienkhop">Hiện</button></div>`
      : hien ? html`<div class="bln-an"><button type="button" class="bln-lk" id="bln-hienkhop">Ẩn dòng khớp</button></div>` : ''}`;
};

export function ngayHtml(o) {
  const { d, t, tt = {}, rows = [], ctx = {}, loc = 'tat', moCs = new Set(), moDong = null, khoaThang = false, doc = null, coFile = true, moLs = new Set(), hienKhop = false } = o;
  const khoa = !!tt.chot || khoaThang, N = nhomNgay(rows, { d, ...ctx }), so = doc ? new Map((doc.may || []).map((s) => [String(s.k), s])) : null;
  const sau = tt.chot && doc && !doc.loi ? sauTinh({ d, rows, ctx, doc, coFile }) : null;   // ngày đã chốt: so số HRM bây giờ với số lúc chốt
  // rà soát lần 5: cách của từng việc máy lỗi (Thử lại chỉ khi còn cần) · số việc máy theo sổ (ngày chưa chốt). Lần 6: tháng đã Chốt tháng → không đếm việc máy
  //   (không Chốt ngày được nữa — trước thanh ghi "N việc máy sẽ làm sau khi chốt" mà nút Chốt ngày tắt)
  const LN = loiNgay({ d, rows, ctx, doc, chot: !!tt.chot }), loiC = new Map(LN.map((y) => [String(y.s.id), y.cach]));
  const M = tt.chot || khoaThang ? null : mayDem({ d, rows, ctx, doc: doc && !doc.loi ? doc : null, nCu: t.n.may });
  const can = N.reduce((a, b) => a + b.cs.reduce((x, c) => x + c.xl.filter(laCan).length, 0), 0), ko = { loc, moCs, moDong, rows, khoa, khoaT: khoaThang, so, dong: dongCua(N), moLs, d, chu: !!o.chu,
    som: !tt.chot && doc && !doc.loi ? { khoa: new Set((doc.khoa || []).map((x) => x.dong)), may: (doc.may || []).filter((s) => s.som), cach: loiC } : null,   // tệp 363: dòng khoá vì Sửa các dòng đã chọn
      // khoaT: phiếu nhập tay chỉ khoá khi Chốt tháng (R1 — không khoá theo ngày)
    sau: sau && { by: new Map(sau.dong.map((x) => [x.dong, x])), ls: sau.ls, so: doc.so || [] },
    mayD: M?.so ? M.dong : null, mayDs: doc && !doc.loi ? doc.may || [] : [] };   // lần 6: số việc máy từng dòng (chip ca) · sổ máy (nhãn "Máy lỗi" ở bảng khoá)
  const R = new Map([...ko.dong].map(([r, k]) => [k, r])), C = congNgay(rows, { d, ...ctx }), tong = N.reduce((a, b) => a + b.cs.reduce((x, c) => x + c.rows.length, 0), 0);
  const than = html`${thanhHtml({ ...o, M }, t, C.nguoi)}<div id="bln-tiendo-w">${tienDoHtml(doc, o.nay ?? Date.now() + 7 * 3600e3, d)}</div>${nhHtml(o)}${tt.chot ? sauHtml({ ...o, coFile, loiC }, sau, R) : ''}
    ${tt.chot ? html`<div class="bln-ld"><h3>Lương cả ngày (đã khoá) · ${C.nguoi} người · theo cơ sở</h3></div>${bangKhoa(N, ko, sau, hienKhop)}`
    : html`<div class="bln-ld"><h3>Lương cả ngày · ${C.nguoi} người · theo ca</h3><div class="bln-loc"><button type="button" id="bln-loc-tat" class="${loc !== 'can' ? 'on' : ''}">Tất cả (${tong} dòng)</button><button type="button" id="bln-loc-can" class="${loc === 'can' ? 'on' : ''}">Chỉ chỗ cần xử lý (${can} dòng)</button></div></div>
    ${GIAI}${N.map((b) => khoiHtml(b, ko))}${congHtml(C)}${somThanh(o, t, suaSom({ d, rows, ctx, doc: doc && !doc.loi ? doc : null }), Number(tt.may?.tong) > 0 && (!doc || doc.loi) ? (doc?.loi ? 'loi' : 'dang') : '')}${loiMoHtml(LN, { ...o, khoaD: new Set((doc && !doc.loi ? doc.khoa || [] : []).map((x) => String(x.dong)).filter((k) => R.has(k))) })}${chotThanh({ ...o, M }, t)}${lsSomHtml(doc && !doc.loi ? doc : null, R, d)}`}`;
  return tt.chot ? html`<div id="bln-ngay" class="khoa" data-d="${d}" data-trang="${t.trang}"><div class="bln-chinh">${than}</div>${BEN}</div>`
    : html`<div id="bln-ngay" data-d="${d}" data-trang="${t.trang}">${than}</div>`;
}

// ---- gói lệnh Chốt ngày: hàm thuần goiChot ở bln_ngay_tinh.js (phần việc 7 — thêm việc Máy gỡ lịch kiểu B, khoá dòng của việc); giữ tên ở đây cho trang gọi.
export { goiChot, goiSuaSom } from './bln_ngay_tinh.js?v=2026.12.31.1';
