// Chữ Việt của từng loại thao tác ở trang LOG hệ thống (tách khỏi he_thong.js 30/11/2026 để có bài thử kiem_tra/log_nhan.mjs).
// Thêm hàm máy chủ có app_log('ten_moi', …) thì thêm chữ vào đây, thêm tên vào bài thử.
export const ACTION = {
  mo_phieu_chot_ca: 'Mở phiếu chốt ca', hoan_thanh_chot_ca: 'Hoàn thành chốt ca', mo_lai_phieu_ca: 'Mở lại phiếu cho nhân viên sửa', mo_lai_phieu_cho_nv: 'Bản đối soát làm lại (NV sửa phiếu gốc)',
  doi_soat_ca: 'Đánh dấu hạng mục đối soát', hoan_thanh_doi_soat: 'Hoàn thành đối soát', mo_lai_doi_soat: 'Mở lại đối soát', sua_ban_doi_soat: 'Sửa bản đối soát',
  doi_soat_cuoi_ngay: 'Đối soát tiền cuối ngày', ke_toan_sua_so_du: 'Kế toán sửa số dư', ke_toan_so_du: 'Kế toán lưu số dư', ke_toan_them_hoa_don: 'Kế toán thêm hóa đơn', ke_toan_them_tai_khoan: 'Thêm tài khoản nhận tiền', ke_toan_sua_tai_khoan: 'Sửa tài khoản nhận tiền', ke_toan_xoa_tai_khoan: 'Xóa tài khoản nhận tiền',
  ke_toan_xoa_hoa_don: 'Kế toán xóa hóa đơn', bao_nhan_hang: 'Báo nhận hàng',
  tao_tuan: 'Tạo tuần', tao_tuan_tu_dong: 'Tạo tuần (tự động)', sua_order: 'Sửa order', xoa_order_tuan: 'Xóa order tuần', bat_dau_xep_lich: 'Bắt đầu xếp lịch', xep_lich: 'Xếp lịch', xep_lich_tong: 'Xếp lịch tổng',
  xep_lich_tu_dong: 'Xếp lịch tự động', chot_tuan: 'Chốt tuần', mo_lai_tuan: 'Mở lại tuần', quay_lai_order: 'Quay lại order', gianh_quyen_xep: 'Giành quyền xếp', vuot_dinh_bien: 'Thêm vượt định biên',
  xoa_lich_tuan: 'Xóa lịch tuần', tu_xep_bo_chong_gio: 'Tự xếp: bỏ ca chồng giờ', mat_o_lich_co_dinh: 'Sửa hồ sơ: mất ô lịch cố định', huy_viec_giao: 'Huỷ việc đã giao', cap_nhat_order_vao_lich: 'Cập nhật order vào lịch',
  sua_cap_bac: 'Sửa cấp bậc', xoa_nhan_vien: 'Xóa nhân viên', doi_vai_tro: 'Đổi vai trò tài khoản', phan_quyen: 'Sửa phân quyền', sua_quyen: 'Sửa phân quyền',
  cap_mat_khau_tam: 'Cấp mật khẩu tạm', cap_mat_khau_hang_loat: 'Cấp mật khẩu hàng loạt', khoa_tai_khoan: 'Khóa tài khoản', mo_khoa_tai_khoan: 'Mở khóa tài khoản',
  dang_xuat_moi_thiet_bi: 'Đăng xuất mọi nơi', tao_tai_khoan: 'Tạo tài khoản riêng', xoa_tai_khoan: 'Xóa tài khoản',
  dang_tai_lieu: 'Đăng nội quy / quy trình', xoa_tai_lieu: 'Xóa tài liệu', danh_dau_doc_noi_quy: 'Đánh dấu đã đọc nội quy', cam_ket: 'Cập nhật cam kết',
  tao_phieu_dao_tao: 'Tạo phiếu đào tạo', xoa_phieu_dao_tao: 'Xóa phiếu đào tạo', khoi_phuc_phieu_dao_tao: 'Khôi phục phiếu đào tạo', xoa_cong_viec: 'Xóa công việc',
  cong_viec_tao: 'Tạo việc', cong_viec_giao: 'Giao việc', cong_viec_bat_dau: 'Nhận việc', cong_viec_bao_cao: 'Báo đã xử lý', cong_viec_lam_lai: 'Yêu cầu làm lại', cong_viec_sua: 'Sửa việc',
  nhan_phan_ca: 'Nhận phần chốt ca', nhan_lai_phan_ca: 'Nhận lại phần chốt ca', xong_phan_ca: 'Xong phần chốt ca', sua_lai_phan_ca: 'Sửa lại phần chốt ca',
  phan_loai_nghi_lam_thay: 'Phân loại nghỉ / làm thay', duyet_nghi_lam_thay: 'Duyệt nghỉ / làm thay', doi_ca_khoi_duyet: 'Đổi ca, khỏi duyệt', bo_dong_nghi_chuyen_quan: 'Bỏ dòng nghỉ (đã chuyển quán)',
  doi_lich_nho_thay: 'Đổi lịch, nhờ người làm thay', doi_co_so_giu_trang_thai: 'Đổi cơ sở, giữ nguyên nghỉ / đi làm', doi_soat_sua_thang: 'Sửa thẳng ca đã đối soát',
  luong_mo_khoa: 'Mở lại bảng công tháng', luong_khoa_lai: 'Chốt lại bảng công tháng', bang_cong_chot: 'Chốt bảng công tháng', hrm_bu: 'Bù ca từ HRM vào web', hrm_bo_bu: 'Bỏ bù ca từ HRM', hrm_khoan_them: 'Thêm khoản cộng / trừ HRM', hrm_khoan_sua: 'Sửa khoản cộng / trừ HRM', hrm_khoan_xoa: 'Xoá khoản cộng / trừ HRM',doi_co_so_di_lam: 'Đổi cơ sở, vẫn đi làm',
  ghep_phieu_chi: 'Ghép phiếu chi trả lương', bo_ghep_phieu_chi: 'Bỏ ghép phiếu chi trả lương', tra_tien_mat_ngoai_le: 'Trả tiền mặt: ca tính HRM / phiếu không phải trả ca',
  qlt_tra_ngoai_them: 'Quản lý tổng trả ngoài', qlt_tra_ngoai_sua: 'Sửa lần Quản lý tổng trả ngoài', qlt_tra_ngoai_xoa: 'Xoá lần Quản lý tổng trả ngoài',
  them_nhan_vien: 'Thêm nhân viên', sua_nhan_vien: 'Sửa hồ sơ nhân viên', ngung_lam: 'Cho nhân viên ngừng làm',
  tao_tai_khoan_thu_viec: 'Tạo tài khoản cho người thử việc',   // tệp 365: Duyệt theo buổi › Người thử việc chưa có tài khoản
  nhap_du_lieu: 'Nhập dữ liệu', xuat_du_lieu_zip: 'Tải gói sao lưu', sao_luu_hong: 'Sao lưu tự động hỏng', them_ca: 'Thêm ca', sua_ca: 'Sửa ca', xoa_ca: 'Xóa ca', xoa_co_so: 'Xóa cơ sở', them_vai_tro: 'Thêm vai trò', sua_vai_tro: 'Sửa vai trò',
  // — Âm tiền, khoản âm, khoản treo —
  am_tien_tru_luong: 'Âm tiền: trừ lương', am_tien_bo_tru_luong: 'Âm tiền: bỏ trừ lương', am_tien_bo_gan: 'Âm tiền: bỏ gán khoản chi', am_tien_quan_chiu: 'Âm tiền: quán chịu', am_tien_bo_quan_chiu: 'Âm tiền: bỏ quán chịu',
  am_tien_thu_khac: 'Âm tiền: ghi Thu khác', am_tien_bo_thu_khac: 'Âm tiền: bỏ ghi Thu khác', am_tien_ghep: 'Âm tiền: ghép hai ca', am_tien_duyet_ghep: 'Âm tiền: duyệt ghép hai ca', am_tien_tu_choi_ghep: 'Âm tiền: từ chối ghép hai ca', am_tien_bo_ghep: 'Âm tiền: bỏ ghép hai ca',
  am_tien_bo_trung_208: 'Âm tiền: gỡ khoản bấm trùng (đợt 1)', am_tien_bo_trung_213: 'Âm tiền: gỡ khoản bấm trùng (đợt 2)',
  khoan_am_sua: 'Khoản âm: sửa', khoan_am_tinh_trang: 'Khoản âm: đổi tình trạng', khoan_am_xoa: 'Khoản âm: xóa',
  stc_treo_dung: 'Khoản treo: ghép sang ca khác', stc_treo_dong: 'Khoản treo: đóng (Thu khác / trừ tiền / quán chịu)',
  lech_nho_tu_tao: 'Ca lệch nhỏ: web tự ghi', lech_nho_huy_tu_tao: 'Ca lệch nhỏ: web tự bỏ', lech_nho_loi: 'Ca lệch nhỏ: web tự ghi bị lỗi', tu_kiem_tien_lech: 'Máy tự kiểm tiền: thấy ca lệch',
  // — Chốt ca, đối soát ca —
  bo_nhan_phan_ca: 'Bỏ nhận phần chốt ca', ca_cach_thu: 'Chọn cách thu tiền mặt của ca', nhan_ket: 'Đếm nhận két đầu ca', dem_lai_ket: 'Hai người đếm lại két', sua_gio_chot: 'Sửa giờ chốt ca', gio_fabi_loi: 'Lỗi lấy giờ Fabi (web tự ghi)',
  ds2_hoan_thanh: 'Hoàn thành đối soát ca', doi_soat_ket_qua: 'Đối soát: ghi kết quả khớp / thiếu / thừa', doi_soat_sua_muc: 'Đối soát: mở lại mục để sửa', doi_soat_mo_khoa: 'Đối soát: mở khóa mục tự khớp', doi_soat_luu_phan_tien: 'Đối soát: lưu phần tiền',
  doi_soat_sua_ban_giao: 'Đối soát: sửa bàn giao', doi_soat_bao_no: 'Đối soát: ghi / sửa khoản báo nợ', doi_soat_bao_no_xoa: 'Đối soát: xóa khoản báo nợ', doi_soat_thu_no: 'Đối soát: thu nợ', doi_soat_sua_thu_no: 'Đối soát: sửa lần thu nợ', doi_soat_bo_thu_no: 'Đối soát: bỏ lần thu nợ',
  doi_soat_muon_thanh_rut_tm: 'Đối soát: đổi khoản mượn thành rút tiền mặt', ghi_nhan_no: 'Ghi khoản nợ của ca', ghi_nhan_no_xoa: 'Xóa khoản nợ của ca', no_doi_loai: 'Đổi loại khoản nợ của ca', no_sang_gia_dinh: 'Chuyển khoản nợ sang gia đình',
  phieu_chi_ck: 'Phiếu chi chuyển khoản: thêm / sửa', phieu_chi_ck_xoa: 'Phiếu chi chuyển khoản: xóa', phieu_chi_ck_sua: 'Phiếu chi chuyển khoản cũ: sửa thành loại khác', tai_file_fabi: 'Tải tệp Fabi lên', nhom_mon_fabi: 'Xếp nhóm món Fabi', fabi_chon_file: 'Ca nhiều file Fabi: chọn cộng hay thay', fabi_doi_ca: 'Chuyển file Fabi về ca Tối hôm trước', ke_toan_tien_ve_cham: 'Kế toán ghi tiền về chậm',
  khieu_nai_lam_thay: 'Khiếu nại nghỉ / làm thay', xu_ly_khieu_nai_lam_thay: 'Xử lý khiếu nại nghỉ / làm thay',
  // — Sổ thu chi —
  stc_chot_ca: 'Sổ thu chi: chốt ca', stc_mo_lai_chot: 'Sổ thu chi: mở lại chốt ca', stc_chot_tien_ca: 'Sổ thu chi: chốt phần tiền của ca', stc_hoan_thanh_ds: 'Sổ thu chi: hoàn thành đối soát ca', stc_mo_lai_hoan_thanh: 'Sổ thu chi: mở lại hoàn thành đối soát',
  stc_doi_luan_chuyen: 'Sổ thu chi: đổi khoản thành luân chuyển', stc_xoa_luan_chuyen: 'Sổ thu chi: xóa luân chuyển của ca', stc_sua_no_ca: 'Sổ thu chi: thêm / sửa nợ của ca', stc_xoa_no_ca: 'Sổ thu chi: xóa nợ của ca', stc_no_ca_thanh_luan_chuyen: 'Sổ thu chi: đổi nợ của ca thành luân chuyển',
  stc_sua_so_fabi: 'Sổ thu chi: sửa số Fabi', stc_duyet_sua_so_fabi: 'Sổ thu chi: duyệt sửa số Fabi', stc_bo_sua_so_fabi: 'Sổ thu chi: bỏ xin sửa số Fabi', stc_sua_theo_fabi: 'Sổ thu chi: sửa số của ca theo Fabi',
  stc_gan_no: 'Sổ thu chi: gán nợ vào ca lệch', stc_huy_gan_no: 'Sổ thu chi: bỏ gán nợ', stc_ghep_cho_duyet: 'Sổ thu chi: ghép hai ca, chờ duyệt', stc_quan_chiu_cho_duyet: 'Sổ thu chi: quán chịu, chờ duyệt', stc_quan_chiu_duyet: 'Sổ thu chi: duyệt quán chịu', stc_quan_chiu_tu_choi: 'Sổ thu chi: từ chối quán chịu',
  stc_huy_xu_ly_lech: 'Sổ thu chi: bỏ xử lý lệch', stc_lech_mo_ca: 'Sổ thu chi: chọn ca chịu lệch mở ca', stc_huy_lech_mo_ca: 'Sổ thu chi: bỏ chọn ca chịu lệch mở ca', stc_tra_ve_ca_web: 'Sổ thu chi: trả các ca về chờ quản lý xem',
  stc_nguoi_no: 'Sổ thu chi: nhắc / không nhắc người nợ', stc_nguoi_no_luu: 'Sổ thu chi: thêm / sửa người nợ', stc_xep_no: 'Sổ thu chi: xếp nợ vào người nợ', cong_no_nguoi: 'Công nợ: xếp các khoản vào một người',
  thu_chi_khoan: 'Thu chi: ghi / sửa khoản', thu_chi_xoa_khoan: 'Thu chi: xóa khoản', thu_chi_sua_khoan_ca: 'Thu chi: sửa khoản của ca', thu_chi_doi_nhom_loat: 'Thu chi: đổi nhóm hàng loạt', thu_chi_doi_soat: 'Thu chi: đánh dấu khoản đã đối soát', thu_chi_bo_doi_soat: 'Thu chi: bỏ dấu đã đối soát',
  thu_chi_thanh_no: 'Thu chi: đổi khoản chi thành nợ', thu_chi_bo_thanh_no: 'Thu chi: bỏ đổi khoản chi thành nợ', thu_chi_doi_cho_vay: 'Thu chi: đổi khoản thành cho vay', chi_luong_gan: 'Gán khoản chi lương cho nhân viên', loai_thu_chi: 'Loại thu chi: thêm / sửa', nhom_thu_chi_doi_ten: 'Nhóm thu chi: đổi tên', nhom_thu_chi_loai: 'Nhóm thu chi: xếp vào loại',
  xoa_phieu_mo_nham: 'Chốt ca: xoá phiếu mở nhầm',
  chot_thang: 'Chốt tháng thu chi', mo_lai_thang: 'Mở lại tháng thu chi', chot_thang_khoan: 'Ghi khoản thu chi ngoài ca', chot_thang_xoa_khoan: 'Xóa khoản thu chi ngoài ca', giao_co_so_chot_thang: 'Giao người chốt tháng theo cơ sở',
  khach_no_tru_luong: 'Khách không trả nợ: trừ lương', khach_no_tru_luong_huy: 'Khách không trả nợ: huỷ trừ lương', ca_thieu_phieu: 'Chốt tháng: ghi ca không có phiếu',
  kho_quy_so_dau: 'Quỹ kho: số dư đầu', kho_quy_ghi: 'Quỹ kho: ghi mượn / chi / trả', kho_quy_tra: 'Quỹ kho: Chủ ghi trả kho', kho_quy_nhan: 'Quỹ kho: kế toán đã nhận', kho_quy_bu_tru: 'Quỹ kho: bù trừ', kho_quy_huy: 'Quỹ kho: huỷ giao dịch', kho_quy_ca_muon: 'Quỹ kho: két ca trả hộ kho',
  khach_no_them: 'Khách nợ: thêm khoản', khach_no_sua: 'Khách nợ: sửa khoản', khach_no_xoa: 'Khách nợ: xóa khoản', khach_no_thu: 'Khách nợ: thu nợ', khach_no_bo_thu: 'Khách nợ: bỏ lần thu', khach_no_gia_dinh: 'Khách nợ: bật / tắt dấu gia đình',
  nguoi_vay: 'Cho vay: thêm / sửa người vay', cho_vay: 'Cho vay: thêm khoản', cho_vay_sua: 'Cho vay: sửa khoản', cho_vay_xoa: 'Cho vay: xóa khoản', tra_no_vay: 'Cho vay: ghi lần trả', tra_no_vay_sua: 'Cho vay: sửa lần trả', tra_no_vay_xoa: 'Cho vay: xóa lần trả', tra_ho_kho_tong: 'Trả hộ kho tổng',
  // — Sổ quỹ —
  so_quy_ngay: 'Sổ quỹ: ghi số của ngày', so_quy_so_du_dau: 'Sổ quỹ: đặt số dư đầu', so_quy_kiem_quy: 'Sổ quỹ: kiểm quỹ', kiem_quy_dieu_chinh: 'Sổ quỹ: điều chỉnh sau kiểm quỹ', so_quy_phieu_rut: 'Sổ quỹ: lập / sửa phiếu rút', so_quy_xac_nhan_rut: 'Sổ quỹ: xác nhận phiếu rút', so_quy_xoa_phieu_rut: 'Sổ quỹ: xóa phiếu rút',
  luan_chuyen_quy: 'Sổ quỹ: luân chuyển quỹ', luan_chuyen_quy_xoa: 'Sổ quỹ: xóa luân chuyển quỹ', quy_ngoai_khoan: 'Quỹ ngoài: ghi / sửa khoản', quy_ngoai_xoa: 'Quỹ ngoài: xóa khoản',
  // — Hàng hóa, nhập hàng —
  hang_hoa_huy_tra_kho: 'Hàng hóa: hủy lần trả kho', hang_hoa_sua_tra_kho: 'Hàng hóa: sửa lần trả kho', hang_hoa_go_bu_ma: 'Hàng hóa: gỡ phần bù của phiếu đã xóa',
  hang_hoa_nhan: 'Hàng hóa: nhận hàng', hang_hoa_ngoai_phieu: 'Hàng hóa: ghi món ngoài phiếu', hang_hoa_khong_hoa_don: 'Hàng hóa: ghi phiếu nhận không hóa đơn', hang_hoa_xoa_phieu_nhan: 'Hàng hóa: xóa phiếu nhận', hang_hoa_tach_hang_thua: 'Hàng hóa: tách hàng thừa ra phiếu riêng', hang_hoa_ghep_ten: 'Hàng hóa: gộp món gõ sai tên vào món trên hoá đơn', hang_hoa_chon_lai: 'Hàng hóa: chọn lại món đúng cho lần nhận không hoá đơn', hang_hoa_ds_mon: 'Hàng hóa: sửa danh sách hàng hoá', hang_hoa_phieu_khd: 'Hàng hóa: phiếu giao không hoá đơn', hang_hoa_mang_truoc: 'Hàng hóa: mang trước một phần',
  hang_hoa_nhan_bu: 'Hàng hóa: nhận hàng giao bù', hang_hoa_xoa_nhan_bu: 'Hàng hóa: xóa lần nhận bù', hang_hoa_hoa_don_bu: 'Hàng hóa: tải hóa đơn bù', hang_hoa_bo_ghep: 'Hàng hóa: bỏ ghép phiếu', hang_hoa_kiem_soat: 'Hàng hóa: xử lý / bỏ mục kiểm soát',
  hang_hoa_doi_soat_xong: 'Hàng hóa: đối soát xong', hang_hoa_mo_lai_doi_soat: 'Hàng hóa: mở lại đối soát', hang_hoa_kt_doi_soat: 'Hàng hóa: kế toán đối soát xong', hang_hoa_kt_mo_lai: 'Hàng hóa: kế toán mở lại', hang_hoa_chot_thang: 'Hàng hóa: chốt tháng', hang_hoa_mo_lai_thang: 'Hàng hóa: mở lại tháng', hang_hoa_tra_kho: 'Hàng hóa: ghi tiền trả kho',
  nhap_hang_hoa_don: 'Nhập hàng: tải phiếu xuất / hóa đơn', nhap_hang_tai_lai: 'Nhập hàng: thay phiếu xuất', nhap_hang_xoa_hoa_don: 'Nhập hàng: xóa phiếu xuất / hóa đơn', nhap_hang_bao_nhan: 'Nhập hàng: báo nhận hàng', nhap_hang_khong_hoa_don: 'Nhập hàng: ghi phiếu nhận không hóa đơn', nhap_hang_ghep_hoa_don: 'Nhập hàng: ghép hóa đơn',
  // — Lịch, order, cơ sở —
  sua_gio_order: 'Sửa giờ mở / đóng order', sua_gio_order_tuan: 'Sửa giờ order của một tuần', sua_cai_dat_order: 'Sửa cài đặt order', dong_order_som: 'Đóng order trước hạn', khoi_phuc_order: 'Khôi phục order', nhap_form_order: 'Nhập order từ tệp Form', them_lich_co_dinh: 'Thêm lịch cố định',
  them_chi_nhanh: 'Thêm cơ sở', sua_chi_nhanh: 'Sửa cơ sở',
  sua_dinh_bien: 'Sửa định biên', sua_gio_ca: 'Sửa giờ ca của cơ sở', sua_lich_co_dinh: 'Sửa ô lịch cố định', xoa_lich_co_dinh: 'Xoá người khỏi lịch cố định', danh_gia_khoi_phuc: 'Đánh giá: khôi phục lần đã xoá', khoi_phuc_lich_tuan: 'Khôi phục lịch tuần đã xoá',   // tệp 266
  // — Nhân viên, đào tạo, đánh giá, công việc —
  di_lam_lai: 'Cho nhân viên đi làm lại', nhap_excel_nhan_vien: 'Nhập nhân viên từ Excel', quyen_cong_them: 'Cộng / bỏ quyền thêm của tài khoản', xem_nhu: 'Xem như người khác', cam_ket_anh: 'Tải / xóa ảnh cam kết', cap_nhat_quy_trinh: 'Báo nhân viên: quy trình có cập nhật',
  dao_tao_phan_cong_huong_dan: 'Đào tạo: phân công người hướng dẫn', dao_tao_phan_cong_ca: 'Đào tạo: phân công theo ca', dao_tao_giao_hang_loat: 'Đào tạo: giao hàng loạt', dao_tao_bo_giao_ca: 'Đào tạo: bỏ giao theo ca', dao_tao_bo_sung: 'Đào tạo: giao mục đào tạo bổ sung', dao_tao_doi_hd_chinh: 'Đào tạo: đổi hướng dẫn chính',
  dao_tao_giao_lai: 'Đào tạo: giao lại cho Cấp 1', dao_tao_lay_lai: 'Đào tạo: lấy lại mục đã giao Cấp 1', dao_tao_xac_nhan_dat: 'Đào tạo: xác nhận đạt', dao_tao_chon_nguoi_nhan_xet: 'Đào tạo: chọn người nhận xét', dao_tao_review: 'Đào tạo: nhận xét cuối phiếu', dao_tao_remind: 'Đào tạo: nhắc hoàn thành phiếu',
  danh_gia_tru: 'Đánh giá: ghi lỗi trừ điểm', danh_gia_sua: 'Đánh giá: sửa lỗi trừ điểm', danh_gia_xoa: 'Đánh giá: xóa lỗi trừ điểm', danh_gia_tra_loi: 'Đánh giá: nhân viên gửi giải trình', danh_gia_giai_trinh: 'Đánh giá: xử lý giải trình', danh_gia_bo_tieu_chi: 'Đánh giá: chọn bộ tiêu chí', danh_gia_ten_tieu_chi: 'Đánh giá: đổi tên tiêu chí', danh_gia_mo_thang: 'Đánh giá: mở / khóa tháng',
  pc_assign_save: 'Bảng phân công: giao người làm', pc_job_save: 'Bảng phân công: sửa việc', pc_custom_save: 'Bảng phân công: thêm / sửa việc riêng', pc_custom_delete: 'Bảng phân công: xóa việc riêng', pc_reassign: 'Bảng phân công: đổi người làm', pc_penalty_set: 'Bảng phân công: quyết định phạt', pc_kt_set: 'Bảng phân công: đổi người làm Kế toán',
  quy_tac_cong_viec: 'Lưu quy tắc giao việc', tao_cuoc_hop: 'Tạo cuộc họp',
  // tệp 265 (lỗi Thấp phần tiền / hàng hoá)
  stc_bo_tich: 'Sổ thu chi: bỏ tích mục đối soát', stc_huy_quan_chiu: 'Sổ thu chi: huỷ đề nghị Quán chịu', stc_khoi_phuc: 'Sổ thu chi: khôi phục phiếu đã xoá', ke_toan_tien_ve_cham_xoa: 'Kế toán xoá tiền về chậm',
};
// thao tác chưa có chữ thì hiện tên mã bỏ dấu gạch dưới
export const actLabel = (a) => ACTION[a] || a.replace(/_/g, ' ');
