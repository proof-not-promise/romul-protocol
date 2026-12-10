import { useEffect, useMemo } from 'react'
import { watch } from '../core'
import { useInvalidate } from './useInvalidate'
import { useRomul } from './useRomul'

export const useWatch = (products = []) => {
  const { data: romul } = useRomul()
  const invalidate = useInvalidate()
  const key = (products || []).map((address) => address.toLowerCase()).sort().join(',')
  const list = useMemo(() => (key ? key.split(',') : []), [key])
  useEffect(() => (romul ? watch(romul, invalidate, list) : undefined), [romul, invalidate, list])
}
