import { create } from 'zustand'

export type DeviceStatus = 'connected' | 'connecting' | 'disconnected'

interface DeviceState {
  status: DeviceStatus
  connect: () => void
  disconnect: () => void
  dialogOpen: boolean
  setDialogOpen: (open: boolean) => void
}

/** Estado del equipo Geova (Raspberry Pi). Hoy es simulado: ver src/services/README.md */
export const useDevice = create<DeviceState>()((set) => ({
  status: 'connected',
  connect: () => {
    set({ status: 'connecting' })
    setTimeout(() => set({ status: 'connected' }), 1200)
  },
  disconnect: () => set({ status: 'disconnected' }),
  dialogOpen: false,
  setDialogOpen: (dialogOpen) => set({ dialogOpen }),
}))

export const DEVICE_LABEL: Record<DeviceStatus, string> = {
  connected: 'Equipo conectado',
  connecting: 'Conectando…',
  disconnected: 'Equipo desconectado',
}
