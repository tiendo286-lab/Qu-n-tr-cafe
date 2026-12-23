// Lõi trang web: phiên đăng nhập, menu theo quyền, chuyển trang (dùng #/duong-dan vì GitHub Pages là trang tĩnh).
import { addDays, focusWeek, unreadCount, vnToday, weekStart } from './data.js?v=2026.12.23.19';
import { rpc, sb, viError } from './sb.js?v=2026.12.23.19';
import { hetPhien } from './het_phien.js?v=2026.12.23.19';
import { dangCho, danhDauDangXuat, moHop, vuaDangXuat } from './phien_lai.js?v=2026.12.23.19';
import { napKhoaMinh } from './khoa_minh.js?v=2026.12.23.19';
import { ROLE_LABELS, dialog, esc, flash, go, html, str, takeFlash } from './ui.js?v=2026.12.23.19';

// Đổi số này mỗi lần phát hành để trình duyệt lấy lại các trang JavaScript mới,
// thay vì giữ bản cũ tối đa 10 phút theo bộ nhớ đệm của GitHub Pages.
const ASSET_VERSION = '2026.12.23.19';

// Menu quản lý (phương án C, 11/11/2026): các mục chia theo nhóm có tiêu đề (Vận hành · Tiền · Nhân sự · Hệ thống).
// [nhãn mục, [[tên tab, đường dẫn, quyền cần (null = ai cũng có; mảng = có 1 trong các quyền)], ...], tham số giữ lại khi chuyển tab, nhóm]
export const HUBS = [
  ['Việc hôm nay', [['Việc hôm nay', '/hom-nay', null]], null, 'Vận hành'],   // bước 62 / 138: trang chủ của cả 5 vai trò
  // 29/11 (anh Tiến): mục "Yêu cầu duyệt" — thẻ Yêu cầu duyệt gom mọi việc chờ duyệt, vào theo VAI (Chủ: 8 loại; Quản lý tổng: 3 loại);
  // 30/11 (anh Tiến: "bỏ tab cũ", rồi "chọn a"): trang Nghỉ & làm thay cũ đã bỏ hẳn. Chủ / Quản lý tổng dùng Duyệt theo buổi; quản lý cơ sở xem từng ca ở trang đối soát của ca.
  // 30/11 (anh Tiến: "đưa về tab này, đặt tên Yêu cầu duyệt"): Nghỉ & làm thay chuyển từ Quản lý ca về đây (trang giữ nguyên, quyền Đối soát như cũ).
  ['Yêu cầu duyệt', [['Yêu cầu duyệt', '/quan-ly/cho-duyet', 'vai:duyet'], ['Duyệt theo buổi', '/quan-ly/duyet-buoi', 'vai:duyet'], ['Giờ cần sửa', '/quan-ly/gio-can-sua', 'vai:duyet']], null, 'Vận hành'],
  ['Quản lý ca', [['Chốt ca', '/ca', 'chot_ca'], ['Sổ thu chi', '/quan-ly/so-thu-chi', 'doi_soat']], 'ngay', 'Vận hành'],   // bước 152: Thu chi / Lệch tiền ca cũ đã gộp vào Sổ thu chi · 04/12: Chênh lệch tiền + Công nợ gộp vào tab Tổng (đường cũ vẫn chuyển hướng)
  // bước 104: Hàng hoá kho tổng tách hẳn khỏi chốt ca — nhận hàng · đối soát · phiếu xuất (kế toán tải) · kiểm soát (giao bù, hoá đơn bổ sung, tiền tháng)
  // 30/11/2026 (anh Tiến duyệt mẫu): Hàng hoá còn MỘT trang "Nhận hàng hoá" (thẻ Nhận hàng · Tổng báo cáo). Các màn thao tác cũ (nhận hàng ?nhan=,
  // đối soát ?ds= / ?xem=, giao bù, phiếu xuất, kiểm soát) vẫn chạy, mở từ trang mới; danh sách cũ vẫn mở được bằng địa chỉ (bỏ dần ở các đợt sau).
  ['Hàng hoá', [['Hàng hoá', '/hang-hoa', ['chot_ca', 'doi_soat', 'ke_toan']]], 'cn', 'Vận hành'],
  ['Xếp lịch tuần', [['Order', '/quan-ly/order', 'xem_tat_ca'], ['Lịch cơ sở', '/quan-ly/lich-co-so', 'xem_tat_ca'], ['Lịch tổng', '/quan-ly/lich-tong', 'bao_cao'],
    ['Cảnh báo', '/quan-ly/canh-bao', 'xep_lich'], ['Chốt & báo cáo', '/quan-ly/bao-cao', 'bao_cao']], 'tuan', 'Vận hành'],
  // bước 109: Bảng phân công công việc chung (Đợt 1) — việc tự tạo theo bảng + Giao việc riêng + Quá hạn & phạt
  ['Công việc', [['Việc của tôi', '/viec', 'nhan_viec'], ['Tất cả công việc', '/quan-ly/giao-viec', 'hop_giao_viec'], ['Bảng phân công', '/cong-viec/phan-cong', 'phan_cong'], ['Quá hạn & phạt', '/cong-viec/qua-han', 'phan_cong']], null, 'Vận hành'],
  ['Chốt tháng', [['Chốt tháng', '/quan-ly/chot-thang', 'chot_thang'], ['Đối soát lương HRM', '/quan-ly/chot-thang/luong-ngay', 'bao_cao']], 'thang', 'Tiền'],   // 11/12: trỏ sang Bảng lương theo ngày (trang cũ đã bỏ; giữ tên mục vì thông báo máy chủ nhắc "Chốt tháng › Đối soát lương HRM")
  // 08/12 (anh Tiến): Quỹ kho thành thẻ của Kế toán (địa chỉ giữ nguyên); chỉ Chủ, Quản lý tổng (xem), Kế toán — giống app__kho_role ở máy chủ
  ['Kế toán', [['Chuyển khoản thực nhận', '/ke-toan/chuyen-khoan', 'ke_toan'], ['File ca Fabi', '/ke-toan/fabi', ['ke_toan', 'doi_soat']], ['Quỹ kho', '/quan-ly/quy-kho', 'vai:quy_kho']], null, 'Tiền'],
  ['Nhân viên & tài khoản', [['Nhân viên', '/quan-ly/nhan-vien', ['quan_ly_nhan_vien', 'dao_tao']], ['Đào tạo', '/cong-viec/dao-tao', null], ['Đánh giá', '/quan-ly/danh-gia', 'doi_soat'], ['Phân quyền', '/quan-ly/phan-quyen', 'phan_quyen']], null, 'Nhân sự'],
  ['Nội quy & quy trình', [['Nội quy', '/noi-quy', null], ['Quy trình', '/quy-trinh', null], ['Cam kết', '/cam-ket', ['ke_toan', 'quan_ly_nhan_vien']]], null, 'Nhân sự'],
  ['Cài đặt', [['Định biên', '/quan-ly/dinh-bien', 'sua_danh_muc'], ['Chi nhánh, ca & vai trò', '/quan-ly/chi-nhanh', 'sua_danh_muc'],
    ['Order ca', '/quan-ly/gio-order', 'cai_gio_order'], ['Lịch cố định', '/quan-ly/lich-co-dinh', 'sua_danh_muc'],
    ['Tài khoản ngân hàng', '/cai-dat/tai-khoan', 'ke_toan'], ['Nhóm món Fabi', '/cai-dat/nhom-mon', 'ke_toan'], ['Loại & nhóm thu chi', '/cai-dat/thu-chi', ['doi_soat', 'chot_thang']]], null, 'Hệ thống'],
  ['Dữ liệu & LOG', [['Dữ liệu & sao lưu', '/quan-ly/du-lieu', 'du_lieu'], ['LOG hệ thống', '/quan-ly/log', 'phan_quyen'], ['👁 Xem như người khác', '/he-thong/xem-nhu', 'phan_quyen']], null, 'Hệ thống'],
  ['Hỗ trợ', [['Yêu cầu hỗ trợ', '/ho-tro', null]], null, 'Hệ thống'],
  ['Của tôi', [['Order ca', '/order', 'order_ca'], ['Lịch của tôi', '/lich', 'xem_lich_minh'], ['Phiếu đào tạo', '/cua-toi/dao-tao', null], ['Công của tôi', '/cua-toi/cong', null], ['Điểm đánh giá', '/cua-toi/danh-gia', null], ['Khoản âm của tôi', '/cua-toi/khoan-am', null]], null, null],
];

// Trang đã làm ở bản mới: đường dẫn → file trong js/pages
const PAGES = {
  '/he-thong/xem-nhu': 'xem_nhu',   // bước 165
  '/dang-nhap': 'dang_nhap',
  '/doi-mat-khau': 'doi_mat_khau',
  '/': 'tong_quan',
  '/order': 'order_nv',
  '/lich': 'lich',
  '/thong-bao': 'thong_bao',
  '/ca': 'chot_ca',
  '/ca/phieu': 'phieu_ca',
  '/ca/mo': 'mo_ca',
  '/ca/xong': 'chot_ca_xong',   // 23/12: trang Chốt ca thành công (tải ảnh phiếu gửi HRM)
  '/quan-ly/doi-soat': 'doi_soat',
  '/ca/doi-soat': 'doi_soat_moi',   // đợt 4 (anh Tiến 24/11 'đổi toàn bộ sang trang mới'): trang đối soát ca mới (3 trang Phần việc · Tiền · Hoàn thành) là trang chính
  '/ca/doi-soat-moi': 'doi_soat_moi',   // tên của trang mới ở đợt 1–3 — giữ cho đường dẫn đã lưu
  '/quan-ly/hop': 'cv_tat_ca', // đường dẫn cũ (thông báo cũ) → Công việc
  '/viec': 'cv_toi',
  '/cong-viec/phan-cong': 'cv_phan_cong',
  '/cong-viec/qua-han': 'cv_qua_han',
  '/quan-ly/giao-viec': 'cv_tat_ca',
  '/noi-quy': 'tai_lieu',
  '/quy-trinh': 'tai_lieu',
  '/tai-lieu/soan': 'soan_tai_lieu',
  '/cong-viec/dao-tao': 'cv_dao_tao',
  '/theo-doi-noi-quy': 'nq_theo_doi',
  '/cam-ket': 'cam_ket',
  '/dao-tao/phieu': 'phieu_dao_tao',
  '/cua-toi/dao-tao': 'dao_tao_cua_toi',
  '/ho-tro': 'ho_tro',
  '/ho-tro/chi-tiet': 'ho_tro_chi_tiet',
  '/quan-ly/order': 'order_ql',
  '/quan-ly/lich-co-dinh': 'lich_co_dinh',
  '/quan-ly/lich-tong': 'lich_tong',
  '/quan-ly/lich-co-so': 'lich_co_so',
  '/quan-ly/canh-bao': 'canh_bao',
  '/quan-ly/bao-cao': 'bao_cao',
  '/quan-ly/dinh-bien': 'dinh_bien',
  '/quan-ly/chi-nhanh': 'chi_nhanh',
  '/quan-ly/nhan-vien': 'nhan_vien',
  '/quan-ly/gio-order': 'gio_order',
  '/quan-ly/tai-khoan': 'nhan_vien', // trang cũ đã gộp vào Nhân viên
  '/quan-ly/phan-quyen': 'phan_quyen',
  '/quan-ly/du-lieu': 'du_lieu',
  '/quan-ly/log': 'he_thong',
  '/ke-toan/chuyen-khoan': 'ke_toan_ck',
  '/ke-toan/fabi': 'ke_toan_fabi',
  '/hom-nay': 'hom_nay',
  '/cai-dat/tai-khoan': 'cai_dat_tk',
  '/cai-dat/nhom-mon': 'cai_dat_nhom_mon',
  '/cai-dat/thu-chi': 'cai_dat_thu_chi',
  '/hang-hoa': 'hang_hoa',   // 30/11: Hàng hoá một trang
  '/hang-hoa/nhan': 'giao_hang',   // bước 104: Hàng hoá (đường dẫn cũ /quan-ly/giao-hang, /ke-toan/hoa-don tự chuyển sang)
  '/hang-hoa/doi-soat': 'giao_hang',
  '/hang-hoa/giao-bu': 'giao_bu',   // tệp 210: nhận hàng giao bù (gắn phiếu gốc)
  '/hang-hoa/phieu-xuat': 'ke_toan_hoa_don',
  '/hang-hoa/kiem-soat': 'hang_kiem_soat',
  '/hang-hoa/cu': 'hang_hoa_cu',   // 18/12: danh sách cũ Nhận hàng · Tổng báo cáo — dự phòng (trang Hàng hoá = theo phiếu IVT; /hang-hoa/ivt tự đổi về /hang-hoa)
  '/hang-hoa/phieu-giao': 'hang_hoa_phieu',   // tệp 271: phiếu giao không hoá đơn · danh sách hàng hoá · mang trước một phần
  '/quan-ly/duyet-buoi': 'duyet_buoi',   // 30/11 (tệp 228): tab riêng Duyệt theo buổi
  '/quan-ly/gio-can-sua': 'gio_sua',   // 30/11 (tệp 227): giờ công sai / trùng cần sửa
  '/quan-ly/cho-duyet': 'cho_duyet',   // 29/11: thẻ Yêu cầu duyệt
  '/quan-ly/chenh-lech': 'chenh_lech',   // 27/11: bảng chênh lệch tiền của các ca (xem + xử lý)
  '/quan-ly/cong-no': 'cong_no',   // bước 95
  '/cua-toi/khoan-am': 'khoan_am_toi',
  '/cua-toi/danh-gia': 'danh_gia_toi',
  '/cua-toi/cong': 'cong_toi',
  '/quan-ly/danh-gia': 'danh_gia',
  '/quan-ly/chot-thang': 'chot_thang',
  '/quan-ly/chot-thang/luong-ngay': 'bang_luong_ngay',   // Bảng lương theo ngày — từ 11/12 thay trang Đối soát lương HRM cũ (Chủ + Quản lý tổng)
  '/quan-ly/chot-thang/tien': 'chot_tien',   // tệp 274: soát và Chốt tiền của quản lý
  '/quan-ly/quy-kho': 'quy_kho',   // tệp 242: Quỹ kho tổng
  '/quan-ly/so-thu-chi': 'so_thu_chi',   // bước 152: chỗ làm tiền duy nhất (thay Thu chi / Lệch tiền ca / Sổ quỹ cũ)
};

export const state = { me: null, unread: 0, warn: 0, tasks: 0, homNay: 0, review: 0, remind: null, support: 0, ka: 0, cd: 0 };
const root = () => document.getElementById('root');

export function can(p) {
  // Chốt tháng: Chủ, Quản lý tổng, Quản lý (máy chủ chỉ cho cơ sở được giao)
  if (p === 'chot_thang') return ['chu', 'ql_tong', 'ql'].includes(state.me?.role);
  return !!state.me?.perms?.[p];
}
// bước 118: nhân viên được cấp thêm quyền Kế toán — có nút đổi qua lại màn nhân viên / màn kế toán (nhớ trên máy này)
export function ktSwitchable() { return !!state.me && !['chu', 'ql_tong', 'ql', 'ke_toan'].includes(state.me.role) && !!state.me.perms?.ke_toan; }
export function ktMode() { try { return localStorage.getItem('ktMode') === '1'; } catch (_) { return false; } }
function setKtMode(on) { try { localStorage.setItem('ktMode', on ? '1' : '0'); } catch (_) { /* bỏ qua */ } }
export function isManager() { return ['chu', 'ql_tong', 'ql', 'ke_toan'].includes(state.me?.role) || (ktSwitchable() && ktMode()); }

export async function loadMe() {
  // C46 (tệp 239): mất mạng / máy chủ bận thì GIỮ phiên, hiện "Thử lại"; chỉ đăng xuất (riêng máy này) khi phiên hết hoặc tài khoản không còn
  state.ban = null;
  const { data, error } = await sb.auth.getSession();
  if (!data?.session) { state.me = null; if (error && !hetPhien(error) && (!error.status || error.status >= 500 || error.status === 429)) state.ban = viError(error); return null; }
  state.uid = data.session.user?.id || null;
  try {
    state.me = await rpc('app_me');
  } catch (e) {
    state.me = null;
    if (!hetPhien(e)) { state.ban = viError(e); return null; }
  }
  if (!state.me) await sb.auth.signOut({ scope: 'local' });
  napKhoaMinh(state.me);
  return state.me;
}

// ---- bước 165: Xem như người khác — dải vàng (ngoài #root, không bị menu theo vai làm ẩn), khung điện thoại 390px,
// chặn tải / xoá ảnh ở web (kho ảnh không đi qua hàm chạy trước của máy chủ), tự tải lại thành Chủ khi hết hạn.
const VA_FRAME = new URLSearchParams(location.search).get('vaframe') === '1';
const VA_MSG = 'Đang xem như người khác — chỉ xem, không lưu được.';
let vaTimer = null; let vaPatched = false; let vaDeadline = 0;
// các thẻ khác cùng trình duyệt dùng chung phiên đăng nhập → bắt đầu / thoát xem như ở một thẻ thì các thẻ kia tải lại cho khớp
window.addEventListener('storage', (e) => { if (e.key === 'vaStamp') location.reload(); });
const vaStamp = () => { try { localStorage.setItem('vaStamp', String(Date.now())); } catch (_) { /* bỏ qua */ } };
const vaMode = () => { try { return localStorage.getItem('vaMode') === 'phone' ? 'phone' : 'desk'; } catch (_) { return 'desk'; } };
function vaSetup() {
  const v = state.me?.view_as;
  if (!v) { document.getElementById('va-bar')?.remove(); return; }
  if (!vaPatched && sb.storage && typeof sb.storage.from === 'function') {
    vaPatched = true; const st = sb.storage; const orig = st.from.bind(st);
    st.from = (bucket) => { const o = orig(bucket); const no = async () => ({ data: null, error: { message: VA_MSG } });
      return new Proxy(o, { get: (t, k) => (['upload', 'remove', 'update', 'move', 'copy', 'createSignedUploadUrl', 'uploadToSignedUrl'].includes(k) ? no : (typeof t[k] === 'function' ? t[k].bind(t) : t[k])) }); };
    // duyệt mã: hàm quản trị tài khoản (cấp mật khẩu tạm, khoá, đăng xuất…) chạy bằng khoá quản trị → máy chủ không chặn được → chặn ở web
    if (sb.functions && typeof sb.functions.invoke === 'function') sb.functions.invoke = async () => ({ data: null, error: { message: VA_MSG } });
  }
  if (VA_FRAME) return;
  if (!vaTimer) {   // duyệt mã: tính theo expires_in (giây, đồng hồ máy chủ); tối thiểu 5 giây để không tải lại liên tục
    const left = Number.isFinite(Number(v.expires_in)) ? Number(v.expires_in) * 1000 : Math.max(0, (Date.parse(v.expires_at) || 0) - Date.now());
    vaDeadline = Date.now() + left;
    vaTimer = setTimeout(() => location.reload(), Math.max(5000, left + 1500)); setInterval(vaBar, 20000);
  }
  vaBar();
}
function vaBar() {
  const v = state.me?.view_as; if (!v || VA_FRAME) return;
  let bar = document.getElementById('va-bar');
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'va-bar'; document.body.insertBefore(bar, document.body.firstChild);
    bar.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-va]'); if (!b) return; const k = b.dataset.va;
      if (k === 'desk' || k === 'phone') { try { localStorage.setItem('vaMode', k); } catch (_) { /* bỏ qua */ } vaBar(); render(); }
      else if (k === 'swap') (await import(`./pages/xem_nhu.js?v=${ASSET_VERSION}`)).pickPerson();
      else if (k === 'exit') {
        try { await rpc('app_view_as_stop'); } catch (e) { alert('Không thoát được (' + viError(e) + ') — đăng xuất để thoát chắc chắn, rồi đăng nhập lại.'); vaStamp(); state.tuDangXuat = true; await sb.auth.signOut({ scope: 'local' }); location.reload(); return; }
        vaStamp(); location.hash = '#/hom-nay'; location.reload();
      }
    });
  }
  const min = Math.max(0, Math.ceil(((vaDeadline || Date.parse(v.expires_at) || 0) - Date.now()) / 60000));
  const who = [v.name, (ROLE_LABELS[v.role] || v.role) + (v.ke_toan ? ' + Kế toán' : ''), (v.branches || []).join(', ')].filter(Boolean).join(' · ');
  const m = vaMode();
  bar.innerHTML = str(html`<span class="va-t">👁 Đang xem như <b>${who}</b> — chỉ xem · còn ${min} phút</span>
    <span class="va-b"><button type="button" class="${m === 'desk' ? 'on' : ''}" data-va="desk">Máy tính</button><button type="button" class="${m === 'phone' ? 'on' : ''}" data-va="phone">Điện thoại</button><button type="button" data-va="swap">Đổi người</button><button type="button" data-va="exit">Thoát</button></span>`);
}

export async function logout() {
  danhDauDangXuat(); state.tuDangXuat = true; try { await sb.auth.signOut({ scope: 'local' }); } finally { state.tuDangXuat = false; }   // tệp 239: chỉ máy này (Đăng xuất mọi nơi ở trang Tài khoản)
  state.me = null; napKhoaMinh(null); state.remind = null; state.tasks = 0; state.homNay = 0; state.review = 0; state.pen = 0; state.support = 0; state.cd = 0; badgeAt = 0;
  go('/dang-nhap');
}

function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  return { path: path || '/', params: Object.fromEntries(new URLSearchParams(qs || '')) };
}

const DUYET_ROLES = ['chu', 'ql_tong'];
const QUY_KHO_ROLES = ['chu', 'ql_tong'];   // + người có quyền Kế toán (app__kho_role ở máy chủ)
const allowedTab = (perm, href) => (perm === 'vai:duyet' ? DUYET_ROLES.includes(state.me?.role)
  : perm === 'vai:quy_kho' ? QUY_KHO_ROLES.includes(state.me?.role) || can('ke_toan')
  : !perm || [].concat(perm).some((p) => can(p)));
export const coQuyKho = () => allowedTab('vai:quy_kho');   // ai vào được trang Quỹ kho (Chủ, Quản lý tổng, Kế toán)
const onPath = (path, href) => path === href || path.startsWith(href + '/');
const visibleTabs = (tabs) => tabs.filter(([, href, perm]) => allowedTab(perm, href));
const badges = () => ({ '/quan-ly/cho-duyet': state.cd, '/thong-bao': state.unread, '/quan-ly/canh-bao': state.warn, '/viec': state.tasks, '/quan-ly/giao-viec': state.review, '/cong-viec/qua-han': state.pen, '/ho-tro': state.support, '/cua-toi/khoan-am': state.ka, '/hang-hoa/nhan': state.ghNhan, '/hang-hoa/giao-bu': state.ghBu, '/hang-hoa/doi-soat': state.ghDs, '/hang-hoa': (state.ghNhan || 0) + (state.ghBu || 0) + (state.ghDs || 0) });

function menuHtml(path) {
  const b = badges();
  let grp;
  return HUBS.map(([label, all, , g]) => {
    const tabs = visibleTabs(all);
    if (!tabs.length) return '';
    // tệp 348: việc chờ mình kiểm tra đã nằm trong số của "Việc của tôi" → số gộp của mục không cộng lần hai
    const n = tabs.reduce((sum, [, href]) => sum + (href === '/quan-ly/giao-viec' && tabs.some(([, h]) => h === '/viec') ? 0 : b[href] || 0), 0);
    const active = tabs.some(([, href]) => onPath(path, href));
    const head = g !== grp ? (grp = g, g ? html`<div class="nav-grp" role="presentation">${g}</div>` : html`<div class="nav-grp sep" role="presentation"></div>`) : '';
    return html`${head}<a class="item ${active ? 'active' : ''}" href="#${tabs[0][1]}"><span>${label}${n ? html` <span class="badge">${n}</span>` : ''}</span></a>`;
  });
}

// Thanh tab con ở đầu trang (chỉ hiện khi mục có từ 2 tab trở lên)
function hubTabs(path, params) {
  for (const [label, all, keepKey] of HUBS) {
    const tabs = visibleTabs(all);
    if (!tabs.some(([, href]) => onPath(path, href))) continue;
    if (tabs.length < 2) return '';
    const keep = keepKey && params[keepKey] ? `?${keepKey}=${encodeURIComponent(params[keepKey])}` : '';
    const b = badges();
    // mục con nằm dưới địa chỉ của mục khác (vd /quan-ly/chot-thang/hrm dưới /quan-ly/chot-thang): chỉ tô mục khớp sát nhất
    const dang = (href) => onPath(path, href) && !tabs.some(([, h]) => h !== href && h.startsWith(href + '/') && onPath(path, h));
    return html`<nav class="hub-tabs" aria-label="${label}">${tabs.map(([l, href]) => html`<a class="${dang(href) ? 'on' : ''}" href="#${href}${keep}">${l}${b[href] ? html` <span class="badge">${b[href]}</span>` : ''}</a>`)}</nav>`;
  }
  return '';
}

const BELL = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>`;

function layout(path, body, flashMsg) {
  const me = state.me;
  const alert = flashMsg ? html`<div class="alert ${flashMsg.kind}" role="status">${flashMsg.message}${flashMsg.link?.href?.startsWith('#/') ? html` <a href="${flashMsg.link.href}">${flashMsg.link.text}</a>` : ''}</div>` : '';
  if (!me) {
    return html`<div class="auth"><div class="auth-hero">
      <div class="logo" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/></svg></div>
      <div class="name">Quản trị cafe</div><div class="tag">Milano Coffee · Lela Cafe</div></div>${alert}${body}</div>`;
  }
  if (isManager()) {
    return html`<div class="layout">
      <nav class="sidebar" aria-label="Menu">
        <div class="brand-row"><div class="brand">Quản trị cafe</div>
          <a class="sb-bell ${path === '/thong-bao' ? 'on' : ''}" href="#/thong-bao" title="Thông báo" aria-label="Thông báo${state.unread ? `, ${state.unread} chưa đọc` : ''}">${BELL}${state.unread ? html`<span class="bell-n">${state.unread}</span>` : ''}</a></div>
        <div class="who">${me.code} – ${me.name} · ${ROLE_LABELS[me.role]}</div>
        <details class="navd" open><summary>☰ Menu</summary>
        <div class="nav">
          ${''/* Tổng quan tạm ẩn (11/11/2026) — anh Tiến chốt lại sau khi đủ tính năng; trang tong_quan.js vẫn giữ */}
          ${me.must_change ? '' : menuHtml(path)}
        </div>
        <div class="bottom">
          ${ktSwitchable() ? html`<button type="button" class="kt-back" data-ktmode="0">↩ Về màn nhân viên</button>` : ''}
          <a href="#/doi-mat-khau">Đổi mật khẩu</a>
          <button type="button" data-logout>Đăng xuất</button>
        </div></details>
      </nav>
      <main class="main">${alert}${body}</main></div>`;
  }
  // 30/11/2026 (anh Tiến: "chỉnh lại cho giống quản lý cho dễ nhìn"): khung như quản lý; điện thoại thêm thanh dưới 4 nút, ẩn ở phiếu chốt ca.
  // Giữ lớp "mobile": CSS của phiếu ca / hỗ trợ dựa vào.
  const b = nvBadges();
  const hid = b['/cua-toi/khoan-am'] + b['/hang-hoa'] + b['/ho-tro'];   // các mục chỉ có trong menu
  return html`<div class="layout mobile nvl ${path === '/ca/phieu' ? 'nvl-phieu' : ''}">
    <nav class="sidebar" aria-label="Menu nhân viên">
      <div class="brand-row"><div class="brand">Quản trị cafe</div>
        <a class="sb-bell ${path === '/thong-bao' ? 'on' : ''}" href="#/thong-bao" title="Thông báo" aria-label="Thông báo${state.unread ? `, ${state.unread} chưa đọc` : ''}">${BELL}${state.unread ? html`<span class="bell-n">${state.unread}</span>` : ''}</a></div>
      <div class="who">${me.code} – ${me.name} · ${ROLE_LABELS[me.role]}</div>
      <details class="navd" open><summary>☰ Menu${hid && !me.must_change ? html` <span class="badge">${hid}</span>` : ''}</summary>
      <div class="nav">${me.must_change ? '' : NV_MENU.map(([group, items]) => {
        const list = items.filter(([, , perm]) => !perm || can(perm));
        return list.length ? html`<div class="nav-grp" role="presentation">${group}</div>${list.map(([label, href]) => html`<a class="item ${onPath(path, href) ? 'active' : ''}" href="#${href}"><span>${label}${b[href] ? html` <span class="badge">${b[href]}</span>` : ''}</span></a>`)}` : '';
      })}</div>
      <div class="bottom">
        ${ktSwitchable() && !me.must_change ? html`<button type="button" class="kt-back" data-ktmode="1">📊 Sang màn Kế toán</button>` : ''}
        <a href="#/doi-mat-khau">Đổi mật khẩu</a>
        <button type="button" data-logout>Đăng xuất</button>
      </div></details>
    </nav>
    <main class="main">${alert}${state.ghNhan && can('chot_ca') && !path.startsWith('/hang-hoa') ? html`<a class="gh-banner" href="#/hang-hoa">🚚 Có ${state.ghNhan} lần hàng kho tổng đang tới — <b>NHẬN HÀNG ›</b></a>` : ''}${body}</main>
    ${me.must_change ? '' : html`<nav class="tabbar pillbar" aria-label="Mục hay dùng">
      ${tabItem(path === '/hom-nay' || path === '/viec', '#/hom-nay', 'Hôm nay', ICONS.viec, state.homNay)}
      ${can('xem_lich_minh') ? tabItem(path.startsWith('/lich'), '#/lich', 'Lịch', ICONS.lich) : ''}
      ${can('order_ca') ? tabItem(path === '/order', '#/order', 'Order', ICONS.order) : ''}
      ${can('chot_ca') ? tabItem(path.startsWith('/ca'), '#/ca', 'Chốt ca', ICONS.ca) : ''}
    </nav>`}</div>`;
}

// Menu của nhân viên: [nhóm, [[nhãn, đường dẫn, quyền cần]]] — tách khỏi HUBS (HUBS có mục không cần quyền, sẽ lộ mục quản lý)
const NV_MENU = [
  ['Ca làm', [['Việc hôm nay', '/hom-nay'], ['Lịch làm', '/lich', 'xem_lich_minh'], ['Order ca', '/order', 'order_ca'], ['Chốt ca', '/ca', 'chot_ca'], ['Nhận hàng', '/hang-hoa', 'chot_ca']]],
  ['Của tôi', [['Công của tôi', '/cua-toi/cong'], ['Khoản âm', '/cua-toi/khoan-am'], ['Điểm đánh giá', '/cua-toi/danh-gia'], ['Phiếu đào tạo', '/cua-toi/dao-tao']]],
  ['Quán', [['Nội quy', '/noi-quy'], ['Quy trình', '/quy-trinh'], ['Hỗ trợ', '/ho-tro']]],
];
const nvBadges = () => ({ '/hom-nay': state.homNay || 0, '/cua-toi/khoan-am': state.ka || 0, '/hang-hoa': can('chot_ca') ? (state.ghNhan || 0) + (state.ghBu || 0) : 0, '/ho-tro': state.support || 0 });

// ---------- Thanh dưới điện thoại của nhân viên + dải 7 ngày (trang Lịch) ----------
const svg = (inner) => html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICONS = {
  lich: svg(html`<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>`),
  viec: svg(html`<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>`),
  ca: svg(html`<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>`),
  order: svg(html`<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>`),
};
function tabItem(on, href, label, icon, badge) {
  return html`<a class="tb-it ${on ? 'on' : ''}" href="${href}">${icon}<span>${label}</span>${badge ? html`<b class="tb-n">${badge}</b>` : ''}</a>`;
}
const WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
// Dải 7 ngày tuần này ở trang Lịch; ngay = ngày đang chọn (0 = Thứ 2)
export function weekStrip(ngay) {
  const today = vnToday();
  const start = weekStart(today);
  return html`<div class="wstrip" role="group" aria-label="Tuần này">${WD.map((w, i) => {
    const d = addDays(start, i);
    const isToday = d === today;
    return html`<a class="ws-d ${isToday ? 'today' : ''} ${ngay === i ? 'sel' : ''}" href="#/lich?tab=cua-toi&ngay=${i}" aria-label="${w} ${d.slice(8, 10)}/${d.slice(5, 7)}${isToday ? ' (hôm nay)' : ''}"><b>${Number(d.slice(8, 10))}</b><span>${w}</span></a>`;
  })}</div>`;
}

function notFound() {
  return { title: 'Không tìm thấy', html: html`<div class="card">Đường dẫn không đúng. <a href="#/">Về trang chủ</a></div>` };
}

// Số chưa đọc + số cảnh báo (tối đa 1 lần/phút)
// Bước 125: hỏi máy chủ CÙNG LÚC thay vì lần lượt (mỗi lần hỏi ~0,3 giây → trước đây chuyển trang khựng ~2 giây mỗi phút).
// Số cảnh báo xếp lịch tính nền (nhiều lần hỏi) — không bắt trang chờ, số mới hiện ở lần chuyển trang sau.
let badgeAt = 0;
let warnBusy = false;
async function refreshBadges() {
  if (!state.me || state.me.must_change || Date.now() - badgeAt < 60000) return;
  badgeAt = Date.now();
  const jobs = [
    unreadCount(state.me.account_id).then((n) => { state.unread = n; }),
    rpc('app_ht_unread').then((n) => { state.support = n; }),
  ];
  // Nhắc hồ sơ nhận hàng kho tổng còn thiếu (máy chủ chỉ gửi 1 lần mỗi ngày)
  if ((can('ke_toan') || can('doi_soat')) && sessionStorage.getItem('nh_tick') !== vnToday()) {
    try { sessionStorage.setItem('nh_tick', vnToday()); } catch (_) { /* bỏ qua */ }
    rpc('app_nh_tick').catch(() => {});
  }
  // bước 104: số lần giao hàng kho tổng đang chờ nhận / chờ đối soát (nhân viên: chỉ cơ sở của mình)
  if (can('chot_ca') || can('doi_soat')) {
    // tệp 348: quản lý cơ sở chỉ đếm quán được giao việc hàng + quán của mình (cùng luật ô chọn cơ sở của trang Hàng hoá — hh_cs.js)
    const khac = state.me.role === 'ql' ? import('./hh_cs.js?v=2026.12.23.19').then((m) => m.csKhac()).catch(() => new Set()) : new Set();
    jobs.push(Promise.all([rpc('app_gh_inbox', { p_branch: null }), khac]).then(([G, khong]) => {
      const mine = new Set((G.my_branches || []).map(Number));
      const rows = (G.rows || []).filter((d) => mine.has(Number(d.branch_id)) || (isManager() ? !khong.has(Number(d.branch_id)) : !mine.size));
      state.ghNhan = rows.filter((d) => d.state === 'dang_chuyen').length;
      state.ghDs = can('doi_soat') ? rows.filter((d) => d.state !== 'dang_chuyen').length : 0;
    }));
    // tệp 210: số món kho còn nợ (chờ giao bù) — nhân viên: cơ sở của mình; quản lý cộng thêm phiếu có hàng giao bù chờ xác nhận vào số của tab Đối soát
    jobs.push(rpc('app_gh_bu_inbox', { p_branch: null }).then((B) => { state.ghBu = (B.owed || []).length; }).catch(() => { state.ghBu = 0; }));
  }
  if (DUYET_ROLES.includes(state.me.role)) jobs.push(rpc('app_duyet_cho_count').then((n) => { state.cd = Number(n) || 0; }).catch(() => { state.cd = 0; }));   // tab Chờ Chủ duyệt
  if (state.me.employee_id) jobs.push(rpc('app_ka_mine').then((K) => { state.ka = K.filter((k) => (k.status === 'chua_xu_ly' || k.auto_tru) && !k.seen_at).length; }));
  if (can('nhan_viec') || can('hop_giao_viec')) {
    jobs.push(rpc('app_viec_reminder').then((r) => { state.remind = r; state.review = r.to_review; state.pen = r.pen_wait || 0; }));
  }
  // tệp 348: số đỏ Việc = đúng số việc trang đang hiện (viec: trang Việc của tôi · hom_nay: trang Việc hôm nay). Lỗi thì giữ số cũ.
  // Màn quản lý không hiện số Hôm nay → không hỏi (với Chủ / Quản lý tổng máy chủ đếm mất ~0,7 giây).
  if (!isManager() || can('nhan_viec')) jobs.push(rpc('app_viec_dem', { p_hom_nay: !isManager() }).then((r) => { if (!r) return; state.tasks = Number(r.viec) || 0; if (r.hom_nay != null) state.homNay = Number(r.hom_nay) || 0; }));
  if (can('xep_lich') && !warnBusy) {
    warnBusy = true;
    (async () => {
      const w = await focusWeek();
      if (w) { const { computeWarnings, warnMenu } = await import('./warnings.js?v=2026.12.23.19'); const { closure, ST_CHOT } = await import('./data.js?v=2026.12.23.19'); const cl = await closure(w.id); state.warn = warnMenu(await computeWarnings(w, { closure: cl }), cl?.status === ST_CHOT); } else state.warn = 0;
    })().catch(() => { /* bỏ qua */ }).finally(() => { warnBusy = false; });
  }
  await Promise.all(jobs.map((j) => j.catch(() => { /* bỏ qua */ })));
}

let cleanup = null;
let renderSeq = 0;
export async function render() {
  if (dangCho()) return;   // a10.6: đang chờ đăng nhập lại, giữ nguyên trang bên dưới
  const seq = ++renderSeq;
  const { path, params } = parseHash();
  const me = state.me;
  vaSetup();   // bước 165
  if (!me && state.ban) {   // C46: đang còn phiên nhưng máy chủ chưa trả lời
    root().innerHTML = str(html`<main class="main" style="max-width:520px;margin:12vh auto;padding:16px"><div class="card stack" id="may-chu-ban" role="alert"><h1 style="font-size:20px;margin:0">Máy chủ đang bận — Thử lại</h1>
      <div>${state.ban}</div><div class="st-meta">Bạn vẫn đang đăng nhập, không cần gõ lại mật khẩu.</div><button type="button" class="btn" id="thu-lai">Thử lại</button></div></main>`);
    document.getElementById('thu-lai').addEventListener('click', async (ev) => { ev.target.disabled = true; ev.target.textContent = 'Đang thử lại…'; await loadMe(); render(); });
    return;
  }
  if (!me && path !== '/dang-nhap') {   // UI-24: nhớ trang đang mở để đăng nhập xong quay lại đúng trang
    if (path !== '/') { try { sessionStorage.setItem('after_login', location.hash.slice(1)); } catch (_) { /* bỏ qua */ } }
    return go('/dang-nhap');
  }
  if (me && path === '/dang-nhap') return go('/');
  if (me && me.must_change && !me.view_as && path !== '/doi-mat-khau') return go('/doi-mat-khau');   // bước 165: đang xem như thì không
  if (path === '/' && me && !me.must_change) return go('/hom-nay');   // bước 138: cả 5 vai trò vào Việc hôm nay trước
  // bước 152: Thu chi / Lệch tiền ca / Sổ quỹ / Khoản âm / Báo cáo ca cũ đã xoá → Sổ thu chi (giữ tháng + cơ sở; khoản âm → lọc Có trừ lương).
  // Thông báo, việc trong Công việc và dấu trang cũ vẫn bấm được.
  const OLD_TAB = { '/quan-ly/thu-chi': 'chi', '/quan-ly/bao-cao-ca': 'chi', '/quan-ly/khoan-am': 'chi', '/quan-ly/lech-tien': 'doi-soat', '/quan-ly/am-tien': 'doi-soat', '/quan-ly/so-quy': 'tong' };
  if (OLD_TAB[path]) {
    const o = { tab: OLD_TAB[path] }; if (params.thang) o.thang = params.thang; if (params.cn) o.cn = params.cn;
    if (path === '/quan-ly/khoan-am' || params.xem === 'khoan-am') o.loc = 'st:tl';
    return go('/quan-ly/so-thu-chi?' + new URLSearchParams(o).toString());
  }
  // 29/11/2026 (anh Tiến: "xoá đối soát cũ"): trang đối soát cũ đã bỏ — mọi đường cũ (thông báo, dấu trang) sang trang đối soát ca #/ca/doi-soat?id=
  if (path === '/quan-ly/duyet-buoi' && params.xem === 'tuan') return go('/quan-ly/chot-thang/luong-ngay');   // 16/12 tối: thẻ Chốt tuần đã bỏ; 19/12: khung Chốt tuần cũng bỏ — Đối soát lương HRM chốt theo ngày
  if (path === '/quan-ly/chot-thang/hrm') return go('/quan-ly/chot-thang/luong-ngay' + (params.thang ? '?thang=' + encodeURIComponent(params.thang) : ''));   // 11/12: trang Đối soát lương HRM cũ đã bỏ
  if (path === '/ca/doi-soat-cu' || path === '/quan-ly/doi-soat/ca' || (path === '/ca/phieu' && String(params.__ds || '') === '1')) return go('/ca/doi-soat' + (params.id ? '?id=' + encodeURIComponent(params.id) : ''));
  // 30/11: tab cũ bỏ với Chủ / Quản lý tổng — đường cũ (thông báo, trang khác) tự sang Duyệt theo buổi, giữ buổi / tháng
  if (path === '/quan-ly/nghi-lam-thay' && DUYET_ROLES.includes(me?.role)) { const q = params.ca ? { ca: params.ca } : params.tab === 'xong' ? { xem: 'lichsu', ...(params.thang ? { thang: params.thang } : {}) } : {}; return go('/quan-ly/duyet-buoi' + (Object.keys(q).length ? '?' + new URLSearchParams(q).toString() : '')); }
  if (path === '/quan-ly/nghi-lam-thay') { flash('Trang Nghỉ & làm thay đã bỏ. Xem từng ca ở trang đối soát của ca.', 'warn'); return go(can('doi_soat') || can('chot_ca') ? '/ca' : '/'); }
  if (path === '/cai-dat/nguoi-vay') return go('/quan-ly/so-thu-chi?tab=tong&xem=no');   // UI-29: mục Người vay đã bỏ từ bước 85 → Công nợ; 04/12 Công nợ ở tab Tổng của Sổ thu chi
  // bước 104: giao hàng kho tổng chuyển sang menu Hàng hoá (giữ link cũ trong thông báo)
  if (path === '/quan-ly/giao-hang') return go((params.nhan ? '/hang-hoa/nhan' : params.ds || params.xem || can('doi_soat') ? '/hang-hoa/doi-soat' : '/hang-hoa/nhan') + (Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : ''));
  // 30/11 (anh Tiến: "đưa sang rồi bỏ"): danh sách Đối soát hàng / Nhận hàng cũ đã bỏ → trang Nhận hàng hoá, đúng mục, giữ cơ sở + lọc ngày
  // 18/12 (tệp 318 + 319): trang Hàng hoá = theo phiếu IVT (lọc toi · vuong · tra · chonhap) — lọc cũ: chờ / đã nhận → Còn vướng, đã đối soát → Tất cả, còn hàng lệch → danh sách cũ
  if ((path === '/hang-hoa/doi-soat' && !params.ds && !params.xem) || (path === '/hang-hoa/nhan' && !params.nhan)) {
    const { tt, nhan, ds, xem, ...keep } = params; const boss = can('doi_soat') || can('ke_toan');
    const v = !boss ? '' : path === '/hang-hoa/nhan' || tt === 'dang' ? 'vuong' : tt === 'xong' ? '' : can('doi_soat') ? 'toi' : '';
    const q = new URLSearchParams({ ...keep, ...(v ? { xem: v } : {}) }).toString(); return go('/hang-hoa' + (q ? '?' + q : ''));
  }
  if (path === '/hang-hoa/ivt') { const q = new URLSearchParams(params).toString(); return go('/hang-hoa' + (q ? '?' + q : '')); }
  if (path === '/hang-hoa' && !params.id && (can('doi_soat') || can('ke_toan')) && (params.tab || ['cho', 'nhan', 'ds', 'lech'].includes(params.xem))) {
    const { tab, xem, ...keep } = params;
    if (xem === 'lech') return go('/hang-hoa/cu?' + new URLSearchParams({ ...keep, xem }).toString());   // ?tab=bc|tt|chot: trang mới giữ cơ sở + tháng
    const v = xem === 'cho' || xem === 'nhan' ? 'vuong' : xem === 'ds' ? '' : xem || (tab === 'tt' ? 'tra' : '');   // 18/12: thẻ Thanh toán kho cũ → lọc "Trả được"
    const q = new URLSearchParams({ ...keep, ...(v ? { xem: v } : {}) }).toString(); return go('/hang-hoa' + (q ? '?' + q : ''));
  }
  if (path === '/dao-tao/phan-cong') return go('/cong-viec/dao-tao');   // 28/11: Phân công đào tạo gộp vào trang Đào tạo (giữ đường cũ trong thông báo)
  if (path === '/ke-toan/hoa-don') return go('/hang-hoa/phieu-xuat' + (Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : ''));
  if (cleanup) { try { cleanup(); } catch (_) { /* bỏ qua */ } cleanup = null; }
  if (me?.view_as && !VA_FRAME && vaMode() === 'phone') {   // bước 165: khung điện thoại 390px (trang chạy trong khung, cùng phiên đăng nhập)
    document.title = 'Xem như · điện thoại · Quản trị cafe';
    root().innerHTML = str(html`<div class="va-phone"><iframe id="va-frame" title="Màn hình điện thoại 390px" src="${location.pathname}?vaframe=1${location.hash}"></iframe></div>`);
    return;
  }
  if (me) await refreshBadges();

  let page;
  const mod = PAGES[path];
  try {
    if (mod) {
      const m = await import(`./pages/${mod}.js?v=${ASSET_VERSION}`);
      if (window.__BAN_MOI) throw new Error('Web vừa có bản mới. Tải lại trang để dùng tiếp.');   // trang vừa tải là mã bản khác: không chạy lẫn hai bản
      if ((m.perm && ![].concat(m.perm).some((p) => can(p))) || (path === '/quan-ly/quy-kho' && !allowedTab('vai:quy_kho'))) page = { title: 'Không có quyền', html: html`<div class="card">Bạn không có quyền vào trang này.</div>` };
      else page = await m.render({ params, me: state.me, can });
    } else {
      page = notFound();
    }
  } catch (e) {
    console.error(e);
    const cau = viError(e), taiLai = /tải lại trang/i.test(cau);   // a10b.10: đọc lỗi thì báo + cho thử lại
    page = { title: 'Lỗi', html: html`<div class="alert error">${cau}</div><div style="margin-top:12px"><button type="button" class="btn secondary" id="trang-lai">${taiLai ? 'Tải lại trang' : 'Thử lại'}</button></div>`,
      mount: () => document.getElementById('trang-lai')?.addEventListener('click', (ev) => { ev.target.disabled = true; if (taiLai) taiBanMoi(); else render(); }) };
  }
  if (seq !== renderSeq) return; // người dùng đã chuyển trang khác
  document.title = `${page.title || 'Quản trị cafe'} · Quản trị cafe`;
  const tabsBar = state.me && isManager() && !state.me.must_change && !page.hideHubTabs ? hubTabs(path, params) : '';
  root().innerHTML = str(layout(path, html`${tabsBar}${page.html}`, takeFlash()));
  const nav = document.querySelector('details.navd');
  if (nav && window.matchMedia('(max-width: 900px)').matches) nav.open = false;
  document.querySelectorAll('[data-logout]').forEach((b) => b.addEventListener('click', () => { if (confirm('Đăng xuất khỏi web?')) logout(); }));   // rà soát 20/11: hỏi lại, tránh chạm nhầm
  document.querySelectorAll('[data-ktmode]').forEach((b) => b.addEventListener('click', () => { const on = b.dataset.ktmode === '1'; setKtMode(on); badgeAt = 0; go('/hom-nay'); }));   // tệp 348: đổi màn thì hỏi lại số đỏ của màn đó
  if (page.mount) {
    try { const c = await page.mount(root()); if (typeof c === 'function') cleanup = c; } catch (e) { console.error(e); alert(viError(e)); }
  }
  window.scrollTo(0, 0);
  // điện thoại: cuộn thanh tab con để thấy tab đang mở
  const onTab = document.querySelector('.hub-tabs a.on');
  if (onTab) { const bar = onTab.parentElement; bar.scrollLeft = onTab.offsetLeft - (bar.clientWidth - onTab.offsetWidth) / 2; }
}


// a9.11 / a9b.14: so docs/version.json với số của MÃ ĐANG CHẠY (không phải số đọc lúc mở trang) — mở lúc mở web, mỗi 10 phút và khi quay lại thẻ.
// Tải lại: lấy lại index.html thẳng từ máy chủ trước, không dùng bản trong bộ nhớ đệm 10 phút.
async function taiBanMoi() {
  try { await fetch(location.pathname + location.search, { cache: 'reload' }); } catch (_) { /* mất mạng: cứ tải lại */ }
  location.reload();
}
async function checkVersion() {
  try {
    const v = (await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json()).v;
    if (v && v !== ASSET_VERSION && !document.getElementById('ver-bar')) {
      const b = document.createElement('div'); b.id = 'ver-bar'; b.setAttribute('role', 'status');
      b.innerHTML = '<span>Web vừa có bản cập nhật mới.</span><button type="button" class="btn sm">Tải lại</button>';
      b.querySelector('button').addEventListener('click', taiBanMoi);
      document.body.appendChild(b);
    }
  } catch (_) { /* mất mạng: bỏ qua */ }
}

function chay() {
  window.addEventListener('hashchange', render);
  checkVersion();
  setInterval(() => { if (!document.hidden) checkVersion(); }, 600000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
  window.addEventListener('het-phien', () => { if (state.me && !state.tuDangXuat && !vuaDangXuat()) moHop(render); });   // máy chủ trả 401 cho một lệnh; thẻ khác cùng máy vừa tự Đăng xuất (tệp 349: mã cũ bị từ chối ngay) thì không mở hộp — thẻ này ra màn đăng nhập như cũ
  sb.auth.onAuthStateChange((event) => {
    if (event !== 'SIGNED_OUT' || !state.me || dangCho()) return;
    if (!state.tuDangXuat && !vuaDangXuat()) { setTimeout(() => { if (state.me) moHop(render); }, 0); return; }   // a10.6
    state.me = null; go('/dang-nhap');
  });
  (async () => { await loadMe(); render(); })();
}

// Mỗi cửa sổ chỉ chạy MỘT bản. index.html cũ (còn trong bộ nhớ đệm) có thể gọi app.js?v=<số cũ> mà nhận mã mới → chuyển sang đúng địa chỉ của mã này.
const soDiaChi = new URL(import.meta.url).searchParams.get('v');
if (!window.__WEB) {
  if (soDiaChi && soDiaChi !== ASSET_VERSION) import(`./app.js?v=${ASSET_VERSION}`);
  else { window.__WEB = ASSET_VERSION; chay(); }
} else if (window.__WEB !== ASSET_VERSION) window.__BAN_MOI = ASSET_VERSION;

export { esc };
