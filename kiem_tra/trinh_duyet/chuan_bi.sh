#!/bin/bash
# Dựng bản web chạy thử trên Chrome với Supabase GIẢ LẬP (không đụng dữ liệu thật).
# Dùng: kiem_tra/trinh_duyet/chuan_bi.sh <thư mục tạm>   rồi mở http://127.0.0.1:8765/index.html?auto=1&routes=...
set -e
D="$(cd "$(dirname "$0")" && pwd)"; GOC="$D/../../docs"; W="${1:?cần thư mục tạm}"
mkdir -p "$W"; rsync -a --exclude test "$GOC/" "$W/"; mkdir -p "$W/test"
cp "$D/sb_gia.js" "$W/js/sb.js"; cp "$D"/{ca_gia.js,viec_gia.js,tl_gia.js,flow_tl.js,dt_gia.js,dt_program.json,flow_dt.js,ht_gia.js,flow_ht.js,kt_gia.js,flow_kt.js,fin_gia.js,fund_gia.js,nh_gia.js,flow_ct.js,flow_ft.js,flow_tk.js,flow_sl.js,flow_nl.js,flow_nh.js,dg_gia.js,flow_dg.js,flow_dlg.js,cv_gia.js,flow_cv.js,flow_pq.js,flow_cm.js,fb_gia.js,flow_fb.js,flow_hl49.js,flow_cv50.js,flow_ca57.js,flow_ck59.js,flow_ds60.js,flow_ck62.js,flow_nhw.js,flow_hh104.js,flow_hh106.js,flow_hhnv.js,flow_ghs.js,flow_hn62.js,flow_cw76.js,flow_cm84.js,flow_cn95.js,pc_gia.js,flow_pc109.js,flow_pcshot.js,flow_ck117.js,flow_kt118.js,catch.js,driver.js,fuzz.js,flow2.js,login.js,wide.js,phone.html} "$W/test/"
cp "$D/flow_x2p.js" "$D/flow_tick63.js" "$D/flow_thuno63c.js" "$D/flow_phieu63d.js" "$D/flow_nhom64.js" "$W/test/" 2>/dev/null || true   # chặng 6.2 trang Duyệt nghỉ & làm thay · 6.3 tích hết mỗi bước
cp "$D/flow_ds172.js" "$D/flow_ds173.js" "$D/flow_dsgate.js" "$W/test/"
cp "$D/flow_px105.js" "$D/flow_ql_tu_ds.js" "$D/flow_vt106.js" "$D/flow_vt107.js" "$D/flow_gh4.js" "$D/flow_bn133.js" "$D/flow_tocdo.js" "$D/flow_ck135.js" "$D/flow_fb136.js" "$W/test/"
if [ "${2:-}" = "--dao-tao-gia" ]; then
  cp "$D/dt_fixture.js" "$W/test/data.js"
else
  python3 -I "$D/dump_web.py" "$D/../../du_lieu/app.sqlite3" "$W/test/data.js"
fi
cp "$D/stc_gia.js" "$D/stc_fixture.js" "$D"/flow_stc*.js "$D/flow_cu152.js" "$D/flow_ds156.js" "$D/flow_gio162.js" "$D/flow_xn165.js" "$D/flow_xn165_quet.js" "$D/flow_ln167.js" "$W/test/" 2>/dev/null || true
cp "$D/flow_dt137.js" "$D/hn_gia.js" "$D/flow_hn138.js" "$D/flow_hd139.js" "$D/flow_nq141.js" "$D/flow_hn142.js" "$W/test/"
python3 - "$W/index.html" <<'PY'
import re,sys; p=sys.argv[1]; s=open(p).read()
s=re.sub(r'(<script type="module" src="js/app\.js(?:\?v=[^"]+)?"></script>)',r'<script src="test/catch.js"></script>\n\1\n<script type="module" src="test/driver.js"></script>',s,count=1)
open(p,'w').write(s)
PY
cp "$D/flow_dt169.js" "$D/flow_dtgop.js" "$D/menu_dt.js" "$W/test/"   # 28/11: trang Đào tạo gộp (flow_dt170 bỏ cùng thẻ Phân công / Chờ kiểm tra kiểu cũ)
cp "$D/flow_ln174.js" "$W/test/"
cp "$D/p5_gia.js" "$D/rct_gia.js" "$D/flow_rct.js" "$D/flow_ct242.js" "$D/flow_ct242b.js" "$W/test/"   # tệp 242: chốt tháng, công nợ, Quỹ kho (phần 5)
cp "$D/flow_lct1.js" "$W/test/"   # luật chốt tiền đợt 1 (tệp 270): ca chờ đối soát chưa vào sổ
cp "$D/lct_gia.js" "$D/flow_lct1b.js" "$D/flow_lct2.js" "$D/flow_ckra.js" "$D/flow_ckcu.js" "$D/flow_ct277.js" "$D/flow_tabno.js" "$D/flow_lct3.js" "$D/flow_lct4.js" "$D/flow_ct281.js" "$D/flow_ct282.js" "$D/flow_thunhieu.js" "$D/flow_ctnotm.js" "$D/flow_vaycu.js" "$D/flow_stc_gop.js" "$W/test/"   # tệp 281: Chốt tháng sửa hết thu chi · luật chốt tiền đợt 1b + 2 (tệp 273, 274): phiếu Chuyển tiền về quỹ trong ca, Chốt tiền · tệp 276: tiền chuyển khoản đi ra · tệp 278: Sửa / Xoá phiếu chi cũ · tệp 280: kế toán đổi số
cp "$D/flow_hh_c4.js" "$W/test/"   # chặng 4
cp "$D/flow_hh1.js" "$D/flow_hh3.js" "$D/flow_hh4.js" "$W/test/"   # 30/11: Hàng hoá một trang — đợt 1 · đợt 3 (hàng thừa tính là giao bù)
cp "$D/flow_dt_c4.js" "$W/test/"   # chặng 4: phiếu đào tạo theo tab ngày thật
cp "$D/flow_dsca.js" "$W/test/"   # đưa Đối soát Fabi về lại Chốt ca
cp "$D/flow_dsm1.js" "$W/test/"   # trang đối soát ca mới — đợt 1 (chỉ xem)
cp "$D/flow_dsm2.js" "$W/test/"   # trang đối soát ca mới — đợt 2 (sửa tại chỗ)
cp "$D/flow_dsm3.js" "$W/test/" 2>/dev/null || true   # đợt 3 (Hoàn thành mới)
cp "$D/flow_dsm4.js" "$W/test/" 2>/dev/null || true   # đợt 4 (chuyển hẳn, độc lập)
cp "$D/flow_noi287.js" "$W/test/"   # tệp 287: dòng nhỏ Ca nào · ai ghi · giờ · tiền mặt / CK dưới mỗi phiếu tiền
cp "$D/flow_pcdt.js" "$W/test/" 2>/dev/null || true   # tệp 174: phân công đào tạo theo ca
cp "$D/flow_bg8.js" "$W/test/"   # việc #8 (tệp 183): việc bàn giao chưa xong luôn hiện cho ca sau
cp "$D/flow_cm182.js" "$W/test/"   # tệp 182: chốt ca ngoài lịch (việc #11)
cp "$D/flow_cs335.js" "$W/test/"   # tệp 335: chốt ca nhầm cơ sở — hỏi lại khi số dư đầu trùng quán khác, chuyển phiếu
cp "$D"/{flow_sodo.js,flow_phatnhieu.js} "$W/test/"   # tệp 348: số đỏ Việc / Hàng hoá khớp trang; quyết nhiều khoản phạt một lần
cp "$D/flow_thongbao.js" "$W/test/"   # 23/12: trang Thông báo chỉ đánh dấu đã đọc tin đã hiện, Xem tin cũ hơn, link thừa dấu #
cp "$D/flow_hn_coso.js" "$W/test/"   # Việc hôm nay đợt 2: Theo dõi theo cơ sở
cp "$D/flow_v2711.js" "$W/test/"   # các việc anh chốt 27/11: thẻ ca, đầu trang điện thoại, số cảnh báo, IN HOA, tệp 188
cp "$D/flow_ck189.js" "$W/test/"   # tệp 189: ảnh bản cam kết đã ký
cp "$D/flow_ck207.js" "$W/test/"   # tệp 207: cam kết ký tay trên web + trang Cam kết
cp "$D/flow_ka_ca.js" "$W/test/"   # khoản âm nối với ca (cần web đủ dữ liệu)
cp "$D/flow_cl.js" "$W/test/"   # bảng Chênh lệch tiền (cần web đủ dữ liệu)
echo "Xong. Chạy: (cd \"$W\" && python3 -m http.server 8765 --bind 127.0.0.1)"
cp "$D/flow_ocfg.js" "$W/test/"   # cài đặt trang Order ca (tệp 192)
cp "$D/flow_pq306.js" "$W/test/"   # quyền Quản lý nhân viên cộng thêm (tệp 306)
cp "$D/flow_dg193.js" "$W/test/"   # tệp 193: phiếu phạt tiền trong đánh giá
cp "$D/flow_nn203.js" "$W/test/"   # tệp 203: người ngoài làm ca
cp "$D/flow_gh5.js" "$W/test/"   # nhận hàng: số lẻ dấu chấm, Nhận lại, giữ ghi chú, không nhân đôi món (29/11)
cp "$D/flow_ls.js" "$W/test/"   # tệp 209: lịch sử phiếu giao
cp "$D/flow_gb.js" "$W/test/"   # tệp 210: nhận hàng giao bù
cp "$D/flow_thua.js" "$W/test/"   # tệp 211: hàng thừa tách phiếu
cp "$D/flow_bg212.js" "$W/test/"   # tệp 212: bỏ ghép · quản lý xoá phiếu nhận nhầm
cp "$D/flow_dgloc.js" "$W/test/"   # bộ lọc Xếp loại + Bộ tiêu chí ở trang Đánh giá
cp "$D/flow_cvno.js" "$W/test/"   # 29/11: khối Khách nợ ở Công việc gập theo cơ sở
cp "$D/flow_orderme.js" "$W/test/"   # 29/11: trang Order của quản lý mở được khi tuần đã tạo (lỗi "me is not defined")
cp "$D/flow_morieng.js" "$W/test/"   # tệp 315: mở order lại cho người được chọn
cp "$D/cd_gia.js" "$D/flow_ccd.js" "$D/flow_ccd2.js" "$D/flow_ccd3.js" "$D/flow_ccd4.js" "$D/flow_ccd5.js" "$W/test/"   # 29–30/11: mục Yêu cầu duyệt (mở với &cd=1)
cp "$D/flow_qt227.js" "$W/test/"   # 30/11: giờ công + chuyển quán (tệp 227, 228)
cp "$D/flow_gdnv.js" "$W/test/"   # 30/11: giao diện nhân viên cùng kiểu quản lý
cp "$D/flow_db229.js" "$W/test/"   # 30/11: Duyệt theo buổi ba nút (tệp 229)
cp "$D/flow_ft366.js" "$W/test/"   # 30/12: ca FULL TIME hai phiếu — một ca, tính một lần (tệp 366)
cp "$D/flow_ft368.js" "$W/test/"   # 30/12: ca FULL TIME — duyệt lại thì phần kia theo, ca lệch hiện đỏ (tệp 368)
cp "$D/flow_dl231.js" "$W/test/"   # 30/11: đổi lịch giữa hai cơ sở rồi nghỉ nhờ người thay (tệp 231)
cp "$D/flow_l237.js" "$W/test/"   # 01/12: khoá lương, dòng không còn khớp, giờ x2 FULL TIME, đổi cơ sở một lần (tệp 237)
cp "$D/flow_tl238.js" "$W/test/"   # 01/12: trừ lương + chênh lệch ca (tệp 238)
cp "$D/flow_tm233.js" "$W/test/"   # 30/11: ghép phiếu chi trả lương tiền mặt (tệp 233)
cp "$D/flow_tmq367.js" "$W/test/"   # 30/12: Quản lý tổng trả ngoài (tệp 367)
cp "$D/flow_gio235.js" "$W/test/"   # 30/11: giờ lạ ở phiếu chốt ca (tệp 235)
cp "$D/flow_dcs232.js" "$W/test/"   # 30/11: đổi cơ sở giữ nguyên trạng thái (tệp 232)
cp "$D/flow_cn.js" "$D/chon_buoi.js" "$W/test/"   # 30/11: thanh chọn ngày của Duyệt theo buổi (chon_buoi.js dùng chung cho các bài chọn buổi)
cp "$D/flow_ccn.js" "$W/test/"   # 01/12: Chốt ca xem từng ngày (tệp 236)
cp "$D/flow_ds240.js" "$W/test/"   # 01/12: đối soát, Fabi, chuyển khoản (tệp 240)
cp "$D/flow_q239.js" "$W/test/"   # 01/12: quyền và đăng nhập (tệp 239)
cp "$D/flow_hh243.js" "$W/test/"   # 01/12: hàng hoá phần 7 — soát lại, huỷ / sửa trả kho, gỡ phần bù, tháng chưa hết (tệp 243)
cp "$D/flow_lv244.js" "$D/flow_bg244.js" "$W/test/"   # 01/12: xếp lịch · công việc · đánh giá (tệp 244)
cp "$D/flow_mo309.js" "$D/flow_mo311.js" "$D/flow_ctqc311.js" "$W/test/"   # 15/12: Mở ca đầu giờ (tệp 309) + đợt 2 khách nợ (tệp 311) + Chốt tháng hiện đề nghị Quán chịu
cp "$D/flow_dbg.js" "$W/test/"   # 01/12: Duyệt theo buổi dọn gọn
cp "$D/flow_cc241.js" "$D/flow_tn241.js" "$W/test/"   # 01/12: chốt ca của nhân viên — nháp, chiều Thu / Chi, xoá phiếu mở nhầm, ai mở phiếu (tệp 241)
cp "$D/flow_sl245.js" "$W/test/"   # 01/12: sao lưu — gói đủ bảng, lỗi thì dừng, báo Chủ khi hỏng (tệp 245)
cp "$D/flow_ten253.js" "$W/test/"   # tệp 253: tên quán trong khung Đổi cơ sở
cp "$D/flow_dt255.js" "$W/test/"   # tệp 255: xoá / khôi phục phiếu đào tạo, người học không tự chấm
cp "$D/flow_tl254.js" "$W/test/"   # tệp 254: người lưu sau bị chặn, phiếu rút chờ chặn chốt tháng, xoá ghi lý do, khôi phục Không tính
cp "$D/flow_vl256.js" "$W/test/"   # tệp 256: phạt, lịch, riêng tư
cp "$D/flow_kn258.js" "$W/test/"   # tệp 258: ô phạt ở khung xử lý khiếu nại, khiếu nại của dòng đã đổi
cp "$D/flow_ten261.js" "$W/test/"   # tệp 261: nhân viên gõ sai tên món — chọn món đúng lúc ghép, gộp tên ở trang lần nhận
cp "$D/flow_khd271.js" "$W/test/"   # tệp 271: phiếu giao không hoá đơn tạo trước · danh sách hàng hoá · mang trước một phần
cp "$D/flow_pgxoa.js" "$W/test/"   # 15/12: Chủ xoá phiếu giao đã có ảnh nhận (chưa nhận xong)
cp "$D/flow_khd289.js" "$W/test/"   # tệp 288 + 289: Chủ bật quản lý tạo phiếu giao cho mọi cơ sở
cp "$D/flow_cl272.js" "$W/test/"   # tệp 272: mở phiếu nhận cũ gõ sai tên ra chọn lại món đúng
cp "$D/flow_tt289.js" "$D/flow_ivt1.js" "$W/test/"   # tệp 292: thanh toán kho theo từng phiếu, phiếu cũ nhập bù
cp "$D/flow_ivt2.js" "$W/test/"   # tệp 318 + 319: trang Hàng hoá mới — quyền theo bước, trả kho trên trang
cp "$D/flow_bukt.js" "$W/test/"   # tệp 322: hàng giao bù — kế toán chốt số cuối trên trang Hàng hoá
cp "$D/flow_hb324.js" "$W/test/"   # tệp 324: hàng bù về cùng chuyến hàng mới — không gọi là hàng thừa, nhắc nhân viên, Việc của tôi
cp "$D/flow_hh_rs19.js" "$W/test/"   # rà soát giao hàng 19/12 đợt 1: quản lý chỉ giao việc hàng, món thiếu đóng không có hàng bù, Việc của tôi mọi tháng, Bỏ tích theo tháng
cp "$D/flow_ks325.js" "$W/test/"   # tệp 330 (rà soát giao hàng 19/12 đợt 2): Kiểm soát — huỷ cần lý do rõ, khoá sau IVT / Chủ tích / đã trả, "Đã giao bù" chỉ hàng dư ngoài hoá đơn
cp "$D/flow_ks337.js" "$W/test/"   # tệp 337 (rà soát giao hàng đợt 5): giao bù một phần — kế toán "Huỷ phần còn lại", Hoàn tác gộp lại
cp "$D/flow_gia330.js" "$W/test/"   # dọn kỹ thuật 22/12: máy chủ giả chặn đúng như tệp 330 (cơ sở, giữ hàng giao bù, gộp tên)
cp "$D/flow_gh_d6.js" "$W/test/"   # tệp 338 (rà soát giao hàng đợt 6): nháp số đếm trên máy chủ, sửa phiếu giao giữ món Ngừng dùng, phiếu hẹn tháng sau
cp "$D/flow_cs_ql.js" "$W/test/"   # 22/12 việc nhỏ rà soát giao hàng: quản lý cơ sở chỉ thấy quán được giao ở ô chọn cơ sở (Hàng hoá, Nhận hàng, Giao bù; Tạo phiếu giao giữ mọi quán)
cp "$D/flow_gh_d4.js" "$W/test/"   # rà soát giao hàng đợt 4 (22/12): màn nhận hàng — số lẻ, tick lại món đã chụp, chặn trùng món ngoài phiếu, ĐVT, hỏi lại số gấp 10 lần
cp "$D/flow_ivt_d4.js" "$W/test/"   # rà soát giao hàng đợt 4: trang Hàng hoá — "✓ Đúng cả ảnh" ở phiếu không hoá đơn
cp "$D/flow_px_d4.js" "$W/test/"   # rà soát giao hàng đợt 4: tải Excel phiếu xuất — "0.500", tổng khác hỏi lại, đổi quán đã nhớ hỏi lại
cp "$D/menu_qk.js" "$W/test/" 2>/dev/null || true   # 08/12: Quỹ kho thành thẻ của Kế toán · flow_qk294 (tệp 294)
cp "$D/flow_qk294.js" "$W/test/" 2>/dev/null || true
cp "$D/flow_qk295.js" "$W/test/" 2>/dev/null || true   # 08/12: Sổ thu chi — đường sang Quỹ kho chỉ cho người xem được
cp "$D/bln_gia.js" "$D/flow_bln_ngay.js" "$W/test/"   # 19/12: Đối soát lương HRM theo ngày — máy chủ giả app_bln_* + bài trang ngày (thay flow_bln304, flow_ct310)
cp "$D/kb_gia.js" "$D/flow_kb353.js" "$W/test/"   # tệp 353: khoá bảng còn sót — máy chủ giả 8 hàm app_* + bài 4 trang cài đặt không còn ghi thẳng bảng
cp "$D/flow_bln_sau.js" "$W/test/"   # 19/12: ngày đã chốt — HRM đổi sau chốt, Lịch sử sửa HRM, Kiểm tra, máy sửa lại
cp "$D/flow_bln_cuoi.js" "$W/test/"   # 19/12: thẻ Cuối tháng 4 bước — khoản ngoài ca đẩy lên HRM, bước 7 Kiểm tra lần cuối, Chốt tháng
cp "$D/flow_bln_nguoi.js" "$W/test/"   # 19/12: thẻ Theo nhân viên — mỗi lần một người cả tháng (chỉ xem)
cp "$D/flow_bln_loai.js" "$W/test/"   # 31/12: thẻ Theo loại việc — gom việc của mọi ngày chưa chốt thành 8 nhóm, lọc người, hộp Cho máy sửa cả loạt
cp "$D/nhh_gia.js" "$D/flow_nh366.js" "$W/test/"   # 30/12: ca Nghỉ hẳn — Chủ chọn tiền ca (Phạt 200.000đ / Trừ cả ca / Không trừ) ở Đối soát lương HRM; ngày còn ca chưa chọn thì chưa Chốt ngày
cp "$D/flow_hrm_nap.js" "$W/test/" 2>/dev/null || true   # 15/12: tiện ích tự lấy Báo cáo lương HRM (hrm_nap.js, hrm_sync.js)
cp "$D/flow_hrm_may.js" "$W/test/"   # 16/12: máy sửa HRM cho tuần đã chốt (tệp 312, hrm_may.js)
cp "$D/flow_hrm_go.js" "$W/test/"   # 18/12: phần 4 — máy gỡ lịch HRM khi HRM tự phạt mà web không phạt (tệp 317)
cp "$D/flow_hh301.js" "$W/test/"   # 09/12: hàng hoá theo người được giao việc hàng (tệp 301)
cp "$D/flow_hh351.js" "$W/test/"   # 23/12: tiền hàng tháng một số = tổng phiếu kho IVT (tệp 351)
cp "$D/flow_t266.js" "$D/flow_t273g.js" "$W/test/"   # 02–03/12: Order / Lịch tổng / Lịch cố định / Bảng công (tệp 266) · nút thấp, tràn ngang màn hẹp — trước quên khai (17/12)
cp "$D/flow_ft331.js" "$W/test/"   # 22/12: Chốt ca báo đỏ khi quá 1 ngày chưa có file Fabi (tệp 331)
cp "$D/flow_quyen345.js" "$W/test/"   # 23/12: người không có ca ở quán đó ngày đó — dòng báo "phần tiền được ẩn" ở Chốt ca và phiếu ca (tệp 345)
cp "$D/flow_phien349.js" "$W/test/"   # 23/12: mật khẩu 8 ký tự + phiên đã đăng xuất hết dùng ngay (tệp 349)
cp "$D/flow_lg352.js" "$W/test/"   # 23/12: "ca nghỉ" một nguồn ở Bảng công và Duyệt theo buổi › Theo người (tệp 352)
cp "$D/flow_dn257.js" "$W/test/"   # 23/12: bài cũ (bước 257) chưa được chép — canh gác thêm
cp "$D/flow_ccx356.js" "$W/test/"   # 23/12: trang Chốt ca thành công + tải ảnh phiếu (tệp 356)
cp "$D/flow_qd355.js" "$W/test/"   # 23/12: quy đổi đơn vị món kho hai đơn vị (tệp 355)
cp "$D/flow_x2k.js" "$W/test/"   # 23/12: người chuyển quán làm hộ — nút Thêm khoản cộng x2 ở Duyệt theo buổi
cp "$D/flow_qm356.js" "$W/test/"   # 23/12: quản lý / nhân viên chỉ xem hàng hoá quán mình (tệp 357)
cp "$D/flow_lc360.js" "$W/test/"   # 24/12: trang LOG hiện lần canh việc tự chạy gần nhất (tệp 360)
cp "$D/flow_tv365.js" "$W/test/"   # 30/12: Duyệt theo buổi — người thử việc chưa có tài khoản: tạo tài khoản, cấp mật khẩu tạm, Đã nghỉ việc (tệp 365)
