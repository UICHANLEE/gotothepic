import { useEffect, useState } from 'react'

/** createObjectURL / revoke를 blob 수명에 맞춤 */
export function useObjectUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null)

  /* eslint-disable react-hooks/set-state-in-effect -- object URL은 effect+cleanup 패턴이 적합 */
  useEffect(() => {
    if (!blob) return
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => {
      URL.revokeObjectURL(u)
      setUrl(null)
    }
  }, [blob])
  /* eslint-enable react-hooks/set-state-in-effect */

  return url
}
