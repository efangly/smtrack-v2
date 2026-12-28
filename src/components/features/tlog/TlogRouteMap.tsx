'use client'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'

import {
  groupStops,
  type RoutePoint,
  type RouteStop,
} from '@/lib/api/tlog/route'
import { formatDateTime } from '@/lib/utils'

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
const STREET_ZOOM = 16
const MARKER_SIZE = 24

const ROUTE_COLORS = {
  route: '#2563eb',
  start: '#16a34a',
  end: '#2563eb',
  alarm: '#dc2626',
}

const ALARM_TITLES: Record<string, string> = {
  ALARM_HIGH: 'อุณหภูมิสูง',
  ALARM_LOW: 'อุณหภูมิต่ำ',
}

// สร้างเป็น DOM + textContent — ค่าจากอุปกรณ์ต้องไม่ถูกตีความเป็น HTML
function popupContent(stops: RouteStop[], total: number): HTMLElement {
  const content = document.createElement('div')
  content.className = 'max-h-40 overflow-y-auto'
  for (const stop of stops) {
    const title = [
      `ตำแหน่งที่ ${stop.no}`,
      stop.no === 1 ? 'จุดเริ่ม' : stop.no === total ? 'จุดสุดท้าย' : '',
      stop.alarm ? ALARM_TITLES[stop.alarm] : '',
    ]
    const lines = [
      title.filter(Boolean).join(' · '),
      stop.timestamp ? formatDateTime(stop.timestamp) : 'ไม่ทราบเวลา',
      stop.temp === null ? '' : `${stop.temp}°C`,
    ]
    const block = content.appendChild(document.createElement('div'))
    block.className = 'mb-1'
    for (const line of lines.filter(Boolean)) {
      block.appendChild(document.createElement('div')).textContent = line
    }
  }
  return content
}

/** หมุดตัวเลข: แจ้งเตือน = แดง, จุดเริ่ม = เขียว, จุดสุดท้าย = น้ำเงิน, อื่น ๆ = ขาว */
function stopIcon(stops: RouteStop[], total: number): L.DivIcon {
  const fill = stops.some((stop) => stop.alarm)
    ? ROUTE_COLORS.alarm
    : stops[0].no === 1
      ? ROUTE_COLORS.start
      : stops[stops.length - 1].no === total
        ? ROUTE_COLORS.end
        : null
  const label =
    stops.length > 2
      ? `${stops[0].no}+`
      : stops.map((stop) => stop.no).join(',')
  const badge = document.createElement('div')
  badge.textContent = label
  badge.style.cssText = [
    'position:absolute',
    'left:50%',
    'top:50%',
    'transform:translate(-50%,-50%)',
    `min-width:${MARKER_SIZE}px`,
    `height:${MARKER_SIZE}px`,
    'padding:0 5px',
    'border-radius:9999px',
    `border:2px solid ${fill ? '#ffffff' : ROUTE_COLORS.route}`,
    `background:${fill ?? '#ffffff'}`,
    `color:${fill ? '#ffffff' : ROUTE_COLORS.route}`,
    'font-size:11px',
    'font-weight:700',
    'line-height:20px',
    'text-align:center',
    'white-space:nowrap',
    'box-shadow:0 1px 3px rgb(0 0 0 / 0.4)',
  ].join(';')
  return L.divIcon({
    html: badge,
    className: 'tlog-stop',
    iconSize: [MARKER_SIZE, MARKER_SIZE],
  })
}

export default function TlogRouteMap({
  route,
  stops,
  interactive = false,
  className,
}: {
  route: RoutePoint[]
  stops: RouteStop[]
  interactive?: boolean
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || route.length === 0) return

    const map = L.map(container, {
      zoomControl: interactive,
      dragging: interactive,
      touchZoom: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
    })
    L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map)

    const line = route.map((point) => L.latLng(point.lat, point.lng))
    L.polyline(line, { color: ROUTE_COLORS.route, weight: 3 }).addTo(map)
    map.fitBounds(L.latLngBounds(line), {
      // เผื่อด้านบนให้ popup ของหมุดบนสุดไม่โดนตัด
      paddingTopLeft: [32, 96],
      paddingBottomRight: [32, 32],
      maxZoom: STREET_ZOOM,
    })

    const markers = L.layerGroup().addTo(map)
    // หมุดที่ทับกันขึ้นกับระดับซูม จึงจัดใหม่ทุกครั้งที่ซูม
    const drawStops = () => {
      const pixels = stops.map((stop) =>
        map.project([stop.lat, stop.lng], map.getZoom()),
      )
      markers.clearLayers()
      for (const group of groupStops(stops, pixels, MARKER_SIZE)) {
        L.marker([group[0].lat, group[0].lng], {
          icon: stopIcon(group, stops.length),
          // เลขน้อยอยู่บน ยกเว้นแจ้งเตือนที่อยู่บนสุดเสมอ
          zIndexOffset: group.some((stop) => stop.alarm)
            ? 10_000
            : -group[0].no,
        })
          // แผนที่นิ่งเลื่อนกลับเองไม่ได้ จึงไม่ให้ popup ดันแผนที่
          .bindPopup(popupContent(group, stops.length), {
            autoPan: interactive,
          })
          .addTo(markers)
      }
    }
    map.on('zoomend', drawStops)
    drawStops()

    return () => {
      map.remove()
    }
  }, [route, stops, interactive])

  // isolate: z-index ภายในของ Leaflet ต้องไม่ทับ navbar/dropdown
  return <div ref={containerRef} className={`isolate ${className ?? ''}`} />
}
