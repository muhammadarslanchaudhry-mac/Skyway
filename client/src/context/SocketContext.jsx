import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'

const SocketContext = createContext(null)

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined

export function SocketProvider({ children }) {
  const [socket] = useState(() => {
    if (import.meta.env.MODE === 'test') return null
    return io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: false,
    })
  })
  const [connected, setConnected] = useState(false)
  const [connectedClients, setConnectedClients] = useState(1)
  const [liveAlerts, setLiveAlerts] = useState([])

  const pushAlert = useCallback((alert) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setLiveAlerts((current) => [{ id, ...alert }, ...current].slice(0, 4))
    setTimeout(() => {
      setLiveAlerts((current) => current.filter((item) => item.id !== id))
    }, 6000)
  }, [])

  const dismissAlert = useCallback((id) => {
    setLiveAlerts((current) => current.filter((item) => item.id !== id))
  }, [])

  useEffect(() => {
    if (!socket) return undefined

    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)
    const onPresence = (payload) => {
      if (typeof payload?.connectedClients === 'number') {
        setConnectedClients(payload.connectedClients)
      }
    }
    const onFlightUpdated = ({ flight, reason }) => {
      if (!flight) return
      if (reason && !reason.toLowerCase().includes('inventory')) {
        pushAlert({
          type: 'info',
          title: `Live update: ${flight.flightNumber}`,
          message: `${flight.origin?.code} → ${flight.destination?.code}: ${reason} (Gate ${flight.gate})`,
        })
      }
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('system:presence', onPresence)
    socket.on('flight:updated', onFlightUpdated)
    socket.connect()

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('system:presence', onPresence)
      socket.off('flight:updated', onFlightUpdated)
      socket.disconnect()
    }
  }, [socket, pushAlert])

  const value = useMemo(
    () => ({
      socket,
      connected,
      connectedClients,
      liveAlerts,
      pushAlert,
      dismissAlert,
    }),
    [socket, connected, connectedClients, liveAlerts, pushAlert, dismissAlert],
  )

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useSocket() {
  const context = useContext(SocketContext)
  if (!context) throw new Error('useSocket must be used inside <SocketProvider>.')
  return context
}
