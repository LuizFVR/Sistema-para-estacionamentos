"use client"

import { useEffect, useRef } from 'react'
import JsBarcode from 'jsbarcode'

interface AccessBarcodeProps {
  value: string
  svgId?: string
}

export function AccessBarcode({ value, svgId }: AccessBarcodeProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    if (!svgRef.current || !value) return

    JsBarcode(svgRef.current, value, {
      format: 'CODE128',
      displayValue: false,
      margin: 0,
      width: 1.4,
      height: 36,
      background: 'transparent',
      lineColor: '#111827',
    })
  }, [value])

  return <svg id={svgId} ref={svgRef} className="w-44 h-10" aria-label={`Codigo de barras ${value}`} />
}
