import { useEffect, useRef, useCallback } from 'react'

type TickHandler = (data: Record<string, unknown>) => void

export function useWebSocket(userId: string | null, token: string | null, onTick: TickHandler) {
  const ws = useRef<WebSocket | null>(null)

  const connect = useCallback(() => {
    if (!userId || !token) return
    const url = `ws://localhost:8000/ws/${userId}?token=${token}`
    ws.current = new WebSocket(url)

    ws.current.onopen = () => {
      console.log('[WS] connected')
    }

    ws.current.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data)
        onTick(data)
      } catch { /* malformed frame */ }
    }

    ws.current.onclose = () => {
      console.log('[WS] disconnected — reconnecting in 3s')
      setTimeout(connect, 3000)
    }

    ws.current.onerror = (err) => {
      console.error('[WS] error', err)
      ws.current?.close()
    }
  }, [userId, token, onTick])

  useEffect(() => {
    connect()
    return () => ws.current?.close()
  }, [connect])

  const subscribe = useCallback((symbols: string[]) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: 'subscribe', symbols }))
    }
  }, [])

  const unsubscribe = useCallback((symbols: string[]) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: 'unsubscribe', symbols }))
    }
  }, [])

  return { subscribe, unsubscribe }
}
