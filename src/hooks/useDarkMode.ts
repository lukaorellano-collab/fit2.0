import { useEffect, useState } from 'react'
import { useProfile, guardarPerfil } from './useProfile'

export function useDarkMode() {
  const { perfil, perfilCargado } = useProfile()
  const [local, setLocal] = useState(false)

  useEffect(() => {
    if (perfilCargado) setLocal(!!perfil?.modoOscuro)
  }, [perfilCargado, perfil?.modoOscuro])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', local)
  }, [local])

  const alternar = async () => {
    const nuevo = !local
    setLocal(nuevo)
    await guardarPerfil({ modoOscuro: nuevo })
  }

  return { modoOscuro: local, alternar }
}
