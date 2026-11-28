import { useCallback, useEffect, useRef, useState } from 'react';
import { apiError } from '../utils/format';

// Tải dữ liệu khi `deps` thay đổi.
//  - loading = true chỉ khi deps đổi (lần đầu / đổi bộ lọc)
//  - reload() tải lại ngầm (không nháy spinner), dùng sau khi thêm/sửa/xóa
export default function useFetch(fetcher, deps = []) {
  const key = JSON.stringify(deps);
  const [result, setResult] = useState({ key: null, data: null, error: '' });
  const [version, setVersion] = useState(0);

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    let cancelled = false;
    fetcherRef
      .current()
      .then((data) => !cancelled && setResult({ key, data, error: '' }))
      .catch((err) => !cancelled && setResult({ key, data: null, error: apiError(err) }));
    return () => {
      cancelled = true;
    };
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { data: result.data, error: result.error, loading: result.key !== key, reload };
}
