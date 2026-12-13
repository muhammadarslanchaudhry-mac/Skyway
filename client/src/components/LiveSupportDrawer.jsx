import { useEffect, useRef, useState } from 'react'
import { Headphones, Send, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'
import { supportApi } from '../services/api.js'

export default function LiveSupportDrawer() {
  const { user } = useAuth()
  const { socket, connected } = useSocket()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [unread, setUnread] = useState(0)
  const bottomRef = useRef(null)

  const roomId = user?.email || 'guest-general'

  useEffect(() => {
    if (!open) return
    supportApi
      .messages(roomId)
      .then((res) => setMessages(res.messages ?? []))
      .catch(() => {})
  }, [open, roomId])

  useEffect(() => {
    if (!socket) return undefined
    socket.emit('support:join', { roomId, role: user?.role || 'customer' })

    const onMessage = (message) => {
      if (message.roomId !== roomId) return
      setMessages((current) => {
        if (current.some((m) => m.id === message.id)) return current
        return [...current, message]
      })
      if (!open) setUnread((n) => n + 1)
    }

    socket.on('support:message', onMessage)
    return () => {
      socket.off('support:message', onMessage)
    }
  }, [socket, roomId, user?.role, open])

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const handleSend = (event) => {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || !socket) return

    socket.emit('support:message', {
      roomId,
      senderId: user?.id || socket.id,
      senderName: user ? `${user.firstName} ${user.lastName}` : 'Guest Traveller',
      senderRole: user?.role || 'guest',
      text: trimmed,
    })
    setText('')
  }

  return (
    <div className="fixed right-5 bottom-5 z-50">
      {open ? (
        <section
          aria-label="SKYWAY Live Support Chat"
          className="flex h-[440px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-card border border-line bg-white shadow-raised"
        >
          <header className="flex items-center justify-between bg-navy-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Headphones className="h-4 w-4 text-sky-brand-200" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-white">SKYWAY Live Support</h2>
                <p className="flex items-center gap-1.5 text-[11px] text-navy-200">
                  <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  {connected ? 'Connected via WebSockets' : 'Reconnecting...'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close live support chat"
              className="rounded-md p-1 text-navy-200 hover:bg-navy-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-surface p-4 text-sm">
            {messages.length === 0 && (
              <div className="rounded-lg border border-line bg-white p-3 text-xs text-muted">
                Need help with seat selection, baggage rules, or a booking change? Send a message — airline staff
                logged into the Staff Portal will receive it live!
              </div>
            )}

            {messages.map((msg) => {
              const isMine = msg.senderRole !== 'admin' || user?.role === 'admin'
              const isStaff = msg.senderRole === 'admin'
              return (
                <div key={msg.id} className={`flex flex-col ${isMine && !isStaff ? 'items-end' : 'items-start'}`}>
                  <span className="mb-0.5 text-[11px] font-medium text-muted">
                    {msg.senderName} {isStaff ? '(Staff)' : ''}
                  </span>
                  <div
                    className={[
                      'max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed',
                      isStaff
                        ? 'border border-sky-brand-200 bg-sky-brand-50 text-navy-900'
                        : 'bg-navy-900 text-white',
                    ].join(' ')}
                  >
                    {msg.text}
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-line bg-white p-3">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message..."
              aria-label="Support message"
              className="h-10 flex-1 rounded-lg border border-navy-200 px-3 text-sm focus:border-sky-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!text.trim() || !connected}
              aria-label="Send message"
              className="btn btn-accent h-10 px-3"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            setUnread(0)
          }}
          className="btn btn-primary relative rounded-full px-4 py-3 shadow-raised"
          aria-label="Open live support chat"
        >
          <Headphones className="h-4 w-4 text-sky-brand-200" aria-hidden="true" />
          <span>Live Support</span>
          {unread > 0 && (
            <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-brand-500 px-1 text-[11px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
      )}
    </div>
  )
}
