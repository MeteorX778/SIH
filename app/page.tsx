"use client"

import type React from "react"

import { useState, useRef, useCallback, useEffect } from "react"
import { NavigationHeader } from "@/components/navigation-header"
import { ChatInterface } from "@/components/chat-interface"
import { MapPanel, type ArgoFloat } from "@/components/map-panel"

export default function HomePage() {
  const [highlightedLocation, setHighlightedLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [chatWidth, setChatWidth] = useState(40) // Default 40% for chat
  const [isResizing, setIsResizing] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const [selectedFloatData, setSelectedFloatData] = useState<ArgoFloat | null>(null)

  const handleLocationHighlight = (location: { lat: number; lng: number } | null) => {
    setHighlightedLocation(location)
    if (location) {
      setTimeout(() => setHighlightedLocation(null), 5000)
    }
  }

  const handleLocationSelect = (location: { lat: number; lng: number; name: string }) => {
    console.log("[v0] Location selected from map:", location)
  }

  const handleFloatDataSelect = useCallback((floatData: ArgoFloat) => {
    console.log("[v0] Float data selected from map:", floatData)
    setSelectedFloatData(floatData)
    setHighlightedLocation({ lat: floatData.lat, lng: floatData.lng })
    setTimeout(() => setHighlightedLocation(null), 5000)
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsResizing(true)
    e.preventDefault()
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return

      const containerRect = containerRef.current.getBoundingClientRect()
      const newChatWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100

      // Constrain between 20% and 80%
      const constrainedWidth = Math.min(Math.max(newChatWidth, 20), 80)
      setChatWidth(constrainedWidth)
    },
    [isResizing],
  )

  const handleMouseUp = useCallback(() => {
    setIsResizing(false)
  }, [])

  useEffect(() => {
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
      document.body.style.cursor = "col-resize"
      document.body.style.userSelect = "none"
    } else {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }
  }, [isResizing, handleMouseMove, handleMouseUp])

  return (
    <div className="h-screen flex flex-col bg-background">
      <NavigationHeader />

      <div ref={containerRef} className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Chat Panel - Resizable on desktop */}
        <div
          className="w-full lg:border-r bg-card/30 h-1/2 lg:h-full border-b lg:border-b-0 flex flex-col"
          style={{
            width: typeof window !== "undefined" && window.innerWidth >= 1024 ? `${chatWidth}%` : "100%",
          }}
        >
          <ChatInterface onLocationHighlight={handleLocationHighlight} selectedFloatData={selectedFloatData} />
        </div>

        {/* Resize Handle - Only visible on desktop */}
        <div
          className="hidden lg:block w-1 bg-border hover:bg-primary/20 cursor-col-resize transition-colors relative group"
          onMouseDown={handleMouseDown}
        >
          <div className="absolute inset-y-0 -left-1 -right-1 flex items-center justify-center">
            <div className="w-1 h-8 bg-muted-foreground/30 rounded-full group-hover:bg-primary/50 transition-colors" />
          </div>
        </div>

        {/* Map Panel - Resizable on desktop */}
        <div
          className="w-full p-4 h-1/2 lg:h-full"
          style={{
            width: typeof window !== "undefined" && window.innerWidth >= 1024 ? `${100 - chatWidth}%` : "100%",
          }}
        >
          <MapPanel
            onLocationSelect={handleLocationSelect}
            highlightedLocation={highlightedLocation}
            onFloatDataSelect={handleFloatDataSelect}
          />
        </div>
      </div>
    </div>
  )
}
