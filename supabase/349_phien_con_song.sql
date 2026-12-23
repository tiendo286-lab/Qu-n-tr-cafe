-- 349 — Đăng xuất rồi thì mã phiên cũ HẾT DÙNG NGAY (quyền & bảo mật đợt 2, anh Tiến duyệt 23/12/2026).
-- Trước: đăng xuất / "Đăng xuất mọi nơi" / khoá tài khoản / cấp mật khẩu tạm xong, mã truy cập cũ vẫn gọi được máy chủ tới khi hết hạn (~1 giờ).
-- Nay: app__pre_request (PostgREST chạy trước MỌI lời gọi) hỏi thêm "phiên của mã này còn trong auth.sessions không"; không còn → HTTP 401, mã PT401.
--
-- An toàn — hàm này chạy cho mọi lời gọi của mọi người nên CHỈ từ chối khi chắc chắn:
--   vai 'authenticated' VÀ session_id đúng dạng uuid VÀ không có dòng auth.sessions VÀ chủ hàm đọc được cả bảng (không bị RLS che).
--   Còn lại — không có claims (việc tự chạy, gọi thẳng CSDL), vai khác (anon, service_role), không có / sai dạng session_id, lỗi bất ngờ — đều CHO QUA như trước.
-- Không chặn app_login_email (BẮT BUỘC, đừng bỏ): hộp "Phiên đã hết — đăng nhập lại" (phien_lai.js) và trang đăng nhập gọi hàm này
--   khi máy còn giữ mã cũ — thư viện đăng nhập của web (supabase-js 2.45.4) KHÔNG xoá được mã của phiên đã mất trên máy chủ,
--   nên chặn hàm này = máy đó không đăng nhập lại được tới khi mã hết hạn. Vai anon vốn gọi được hàm này nên không mở thêm gì.
-- Giới hạn còn lại: ảnh trong kho ảnh (Storage) không đi qua cửa này — mã cũ còn tải ảnh được tới khi hết hạn.
--
-- CẢNH BÁO (như tệp 145): app__pre_request hỏng = cả web hỏng. Chạy xong đăng nhập thử ngay bằng tài khoản thử.
--   Gỡ nhanh: chạy lại bản app__pre_request trước tệp này (bỏ 4 dòng "tệp 349" ở đầu thân hàm và biến song).
--   Gỡ khẩn cấp: alter role authenticator reset pgrst.db_pre_request; notify pgrst, 'reload config';
-- Chạy lại nhiều lần không sao.

create or replace function public.app__phien_con_song() returns boolean
language plpgsql stable security definer set search_path = pg_catalog, public, auth as $$
declare c jsonb; s text;
begin
  c := nullif(pg_catalog.current_setting('request.jwt.claims', true), '')::jsonb;
  if c is null or pg_catalog.jsonb_typeof(c) <> 'object' or coalesce(c ->> 'role', '') <> 'authenticated' then return true; end if;
  s := c ->> 'session_id';
  if s is null or s !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then return true; end if;
  if exists (select 1 from auth.sessions x where x.id = s::uuid) then return true; end if;
  -- Không thấy phiên. Bảng auth.sessions bật RLS mà không có luật nào: vai không được bỏ qua RLS sẽ thấy bảng RỖNG (không báo lỗi)
  -- → "không thấy" lúc đó không có nghĩa là phiên đã chết → cho qua, không khoá nhầm cả web.
  if pg_catalog.row_security_active('auth.sessions'::pg_catalog.regclass) then return true; end if;
  return false;
exception when others then
  return true;   -- lỗi bất ngờ khi tra (mất quyền đọc, đổi cấu trúc bảng…): thà hở như trước còn hơn khoá nhầm
end $$;
revoke all on function public.app__phien_con_song() from public, anon, authenticated;

-- Thân hàm lấy từ bản đang chạy (tệp 145 + 239), chỉ thêm khối "tệp 349" ở đầu.
create or replace function public.app__pre_request() returns void
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v public.view_as; p text; ro boolean := false; song boolean := true;
begin
  -- tệp 349: phiên đã đăng xuất / bị thu hồi thì mã cũ hết dùng ngay. Lệnh từ chối đặt NGOÀI mọi khối bắt lỗi (khối bắt lỗi nuốt mọi lỗi).
  begin song := public.app__phien_con_song(); exception when others then song := true; end;   -- hàm tra phiên mất / không gọi được: cho qua như trước
  if not coalesce(song, true) and coalesce(pg_catalog.current_setting('request.path', true), '') !~ '/rpc/app_login_email$' then
    raise sqlstate 'PT401' using message = 'Phiên đăng nhập đã hết — hãy đăng nhập lại.'; end if;
  begin   -- dò phiên xem như trong khối bắt lỗi (lỗi gì cũng bỏ qua)
    v := public.app__view_as_row(public.app__real_account());
    p := coalesce(pg_catalog.current_setting('request.path', true), '');
    ro := v.session_id is not null and p !~ '/rpc/app_view_as_(start|stop)$';   -- nhận cả đường dẫn có tiền tố (/rest/v1/rpc/...)
  exception when others then ro := false;
  end;
  -- bật chỉ đọc NGOÀI khối bắt lỗi: transaction_read_only đặt trong khối con bị hoàn lại khi khối kết thúc
  -- tệp 239: mật khẩu tạm chỉ được đọc tài khoản của mình và đổi mật khẩu
  if coalesce(pg_catalog.current_setting('request.path', true), '') !~ '/rpc/app_(me|password_changed|touch_login|login_email)$' and public.app__phai_doi_mk() then
    raise exception 'Bạn đang dùng mật khẩu tạm — hãy đổi mật khẩu trước khi dùng tiếp.'; end if;
  if ro then perform pg_catalog.set_config('transaction_read_only', 'on', true); end if;
end $$;
grant execute on function public.app__pre_request() to anon, authenticated;   -- đã có từ tệp 145; ghi lại cho chắc

insert into public.app_migrations(file) values ('349_phien_con_song.sql') on conflict (file) do nothing;
