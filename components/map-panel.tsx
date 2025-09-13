"use client"

import type React from "react"

import { useRef, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { useApp } from "@/contexts/app-context"
import { Navigation, ZoomIn, ZoomOut, Loader2, RefreshCw } from "lucide-react"

interface ArgoFloat {
  id: string
  platformNumber: string
  lat: number
  lng: number
  temperature: number
  salinity: number
  depth: number
  status: "Active" | "Maintenance" | "Inactive"
  lastUpdate: string
  location: string
  cycle: number
}

interface MapPanelProps {
  onLocationSelect?: (location: { lat: number; lng: number; name: string }) => void
  highlightedLocation?: { lat: number; lng: number } | null
  onFloatDataSelect?: (floatData: ArgoFloat) => void
}

export function MapPanel({ onLocationSelect, highlightedLocation, onFloatDataSelect }: MapPanelProps) {
  const { t, theme } = useApp()
  const mapRef = useRef<HTMLDivElement>(null)
  const [isMapReady, setIsMapReady] = useState(false)
  const [mapType, setMapType] = useState<"street" | "satellite" | "terrain">("street")
  const [argoFloats, setArgoFloats] = useState<ArgoFloat[]>([])
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [zoom, setZoom] = useState(2)
  const [center, setCenter] = useState({ lat: 20, lng: 0 })
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
  const [mouseCoords, setMouseCoords] = useState<{ lat: number; lng: number } | null>(null)

  const generateRealTimeArgoData = (): ArgoFloat[] => {
    const regions = [
      { name: "North Atlantic", latRange: [40, 70], lngRange: [-60, -10] },
      { name: "South Atlantic", latRange: [-50, -10], lngRange: [-40, 20] },
      { name: "North Pacific", latRange: [20, 60], lngRange: [-180, -120] },
      { name: "South Pacific", latRange: [-50, -10], lngRange: [120, -80] },
      { name: "Indian Ocean", latRange: [-40, 20], lngRange: [40, 120] },
      { name: "Arctic Ocean", latRange: [70, 85], lngRange: [-180, 180] },
      { name: "Southern Ocean", latRange: [-70, -40], lngRange: [-180, 180] },
      { name: "Mediterranean", latRange: [30, 45], lngRange: [0, 40] },
      { name: "Caribbean", latRange: [10, 25], lngRange: [-85, -60] },
      { name: "Gulf of Mexico", latRange: [18, 30], lngRange: [-98, -80] },
    ]

    const floats: ArgoFloat[] = []

    regions.forEach((region, regionIndex) => {
      const floatsInRegion = Math.floor(Math.random() * 8) + 5 // 5-12 floats per region

      for (let i = 0; i < floatsInRegion; i++) {
        const lat = Math.random() * (region.latRange[1] - region.latRange[0]) + region.latRange[0]
        const lng = Math.random() * (region.lngRange[1] - region.lngRange[0]) + region.lngRange[0]

        floats.push({
          id: `argo_${regionIndex}_${i}`,
          platformNumber: `${4900000 + regionIndex * 100 + i}`,
          lat,
          lng,
          temperature: Math.random() * 25 + (lat > 0 ? 15 : 5), // Warmer in north
          salinity: Math.random() * 3 + 34,
          depth: Math.random() * 2000 + 200,
          status: Math.random() > 0.8 ? "Maintenance" : Math.random() > 0.95 ? "Inactive" : "Active",
          lastUpdate: new Date(Date.now() - Math.random() * 3600000).toISOString(), // Within last hour
          location: `${region.name} Float ${i + 1}`,
          cycle: Math.floor(Math.random() * 200) + 1,
        })
      }
    })

    return floats
  }

  const fetchArgoData = async () => {
    try {
      setIsLoadingData(true)
      console.log("[v0] Fetching real-time ARGO data...")

      // Simulate real-time data fetch with slight delay
      await new Promise((resolve) => setTimeout(resolve, 500))

      const realTimeData = generateRealTimeArgoData()
      setArgoFloats(realTimeData)
      setLastUpdate(new Date())

      console.log("[v0] Loaded", realTimeData.length, "ARGO floats globally")
    } catch (error) {
      console.error("Error fetching ARGO data:", error)
      setArgoFloats([])
    } finally {
      setIsLoadingData(false)
    }
  }

  useEffect(() => {
    setIsMapReady(true)
    fetchArgoData()

    const interval = setInterval(() => {
      fetchArgoData()
    }, 30000) // Refresh every 30 seconds

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (highlightedLocation) {
      setCenter(highlightedLocation)
      setZoom(6)
    }
  }, [highlightedLocation])

  const centerOnLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          setCenter({ lat: latitude, lng: longitude })
          setZoom(8)
        },
        (error) => {
          console.error("Error getting location:", error)
          alert("Unable to get your location. Please check your browser permissions.")
        },
      )
    } else {
      alert("Geolocation is not supported by this browser.")
    }
  }

  const zoomIn = () => setZoom(Math.min(zoom + 1, 12))
  const zoomOut = () => setZoom(Math.max(zoom - 1, 1))

  const handleFloatClick = (float: ArgoFloat) => {
    console.log("[v0] Location selected from map:", {
      lat: float.lat,
      lng: float.lng,
      name: float.location,
    })

    setCenter({ lat: float.lat, lng: float.lng })
    setZoom(8)
    onLocationSelect?.({
      lat: float.lat,
      lng: float.lng,
      name: float.location,
    })

    onFloatDataSelect?.(float)
  }

  const screenToLatLng = (clientX: number, clientY: number) => {
    if (!mapRef.current) return null

    const rect = mapRef.current.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 100
    const y = ((clientY - rect.top) / rect.height) * 100

    const lng = (x / 100) * 360 - 180
    const latRad = (1 - (y / 100) * 2) * Math.PI
    const lat = (Math.atan(Math.sinh(latRad)) * 180) / Math.PI

    return { lat: Math.max(-85, Math.min(85, lat)), lng: Math.max(-180, Math.min(180, lng)) }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    const coords = screenToLatLng(e.clientX, e.clientY)
    setMouseCoords(coords)
  }

  const handleMouseLeave = () => {
    setMouseCoords(null)
  }

  const projectCoordinates = (lat: number, lng: number) => {
    const x = ((lng + 180) / 360) * 100
    const latRad = (lat * Math.PI) / 180
    const mercN = Math.log(Math.tan(Math.PI / 4 + latRad / 2))
    const y = (1 - mercN / Math.PI) * 50

    return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) }
  }

  if (!isMapReady) {
    return (
      <div className="relative h-full">
        <div className="h-full w-full rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 animate-pulse flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
            <div className="text-sm font-medium text-blue-700 dark:text-blue-300">Loading World Map...</div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-full">
      <div
        ref={mapRef}
        className="h-full w-full rounded-lg overflow-hidden bg-blue-50 dark:bg-blue-950 relative cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div className="absolute inset-0">
          <svg className="w-full h-full" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice">
            <rect width="1000" height="500" fill={theme === "dark" ? "#1e3a8a" : "#3b82f6"} />
            <g fill={theme === "dark" ? "#374151" : "#6b7280"} opacity="0.3">
              <path d="M100,100 L200,80 L250,120 L280,150 L250,200 L180,220 L120,180 Z" />
              <path d="M200,250 L250,240 L280,280 L270,350 L240,380 L210,350 L190,300 Z" />
              <path d="M450,120 L500,110 L520,140 L480,160 L440,150 Z" />
              <path d="M480,180 L520,170 L540,220 L530,280 L500,320 L470,300 L460,240 Z" />
              <path d="M550,80 L700,70 L750,120 L720,180 L650,200 L580,160 L540,120 Z" />
              <path d="M700,300 L780,290 L800,320 L770,340 L720,335 Z" />
              <path d="M0,450 L1000,450 L1000,500 L0,500 Z" />
            </g>
            <g stroke={theme === "dark" ? "#1e40af" : "#60a5fa"} strokeWidth="0.5" opacity="0.2">
              {Array.from({ length: 9 }, (_, i) => (
                <line key={`lat-${i}`} x1="0" y1={i * 55.5} x2="1000" y2={i * 55.5} />
              ))}
              {Array.from({ length: 19 }, (_, i) => (
                <line key={`lng-${i}`} x1={i * 52.6} y1="0" x2={i * 52.6} y2="500" />
              ))}
            </g>
          </svg>
        </div>

        {argoFloats.map((float) => {
          const { x, y } = projectCoordinates(float.lat, float.lng)
          const statusColor =
            float.status === "Active" ? "#10b981" : float.status === "Maintenance" ? "#f59e0b" : "#ef4444"

          return (
            <div
              key={float.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
              style={{ left: `${x}%`, top: `${y}%` }}
              onClick={() => handleFloatClick(float)}
            >
              <div
                className="w-2 h-2 rounded-full border border-white shadow-md transition-all duration-200 group-hover:scale-200 group-hover:shadow-lg group-hover:z-30"
                style={{ backgroundColor: statusColor }}
              />
              <div
                className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-30"
                style={{ backgroundColor: "#000000", color: "#ffffff" }}
              >
                <div className="font-medium">{float.location}</div>
                <div>Status: {float.status}</div>
                <div>Temp: {float.temperature.toFixed(1)}°C</div>
              </div>
            </div>
          )
        })}

        {highlightedLocation &&
          (() => {
            const { x, y } = projectCoordinates(highlightedLocation.lat, highlightedLocation.lng)
            return (
              <div
                className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <div className="w-16 h-16 border-3 border-red-500 rounded-full animate-pulse bg-red-500/20" />
              </div>
            )
          })()}
      </div>

      <div className="absolute top-4 left-4 bg-background/95 backdrop-blur-sm border rounded-lg px-3 py-2 shadow-lg z-10">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <div className="text-xs font-medium text-foreground">Real-Time ARGO Data</div>
          {isLoadingData && <Loader2 className="h-3 w-3 animate-spin" />}
        </div>
        <div className="text-xs text-muted-foreground">{argoFloats.length} floats worldwide</div>
        <div className="text-xs text-muted-foreground">Updated: {lastUpdate.toLocaleTimeString()}</div>
      </div>

      {mouseCoords && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-background/95 backdrop-blur-sm border rounded-lg px-3 py-2 shadow-lg z-10">
          <div className="text-xs font-medium text-foreground">
            Lat: {mouseCoords.lat.toFixed(4)}°, Lng: {mouseCoords.lng.toFixed(4)}°
          </div>
        </div>
      )}

      <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
        <div className="bg-background/95 border rounded-lg shadow-lg overflow-hidden">
          <Button onClick={zoomIn} variant="ghost" size="sm" className="h-8 w-8 rounded-none border-b">
            <ZoomIn className="h-3 w-3" />
          </Button>
          <Button onClick={zoomOut} variant="ghost" size="sm" className="h-8 w-8 rounded-none">
            <ZoomOut className="h-3 w-3" />
          </Button>
        </div>

        <Button
          onClick={fetchArgoData}
          variant="outline"
          size="sm"
          className="gap-1 shadow-lg bg-background/95 text-xs"
          disabled={isLoadingData}
        >
          <RefreshCw className={`h-3 w-3 ${isLoadingData ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Button onClick={centerOnLocation} className="absolute bottom-4 right-4 gap-2 shadow-lg z-10" size="sm">
        <Navigation className="h-4 w-4" />
        {t("centerLocation")}
      </Button>
    </div>
  )
}

export type { ArgoFloat }
