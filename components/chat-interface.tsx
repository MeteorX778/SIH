"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useApp } from "@/contexts/app-context"
import {
  Send,
  Mic,
  MicOff,
  MapPin,
  Thermometer,
  Droplets,
  Loader2,
  ChevronDown,
  BarChart3,
  Database,
  Zap,
  FileText,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { ArgoFloat } from "@/components/map-panel"

interface Message {
  id: string
  content: string
  sender: "user" | "assistant"
  timestamp: Date
  data?: any
  location?: { lat: number; lng: number; name: string }
  metadata?: {
    processingTime?: number
    dataSource?: string
    queryType?: string
    sqlQuery?: string
  }
}

interface ChatInterfaceProps {
  onLocationHighlight?: (location: { lat: number; lng: number } | null) => void
  selectedFloatData?: ArgoFloat | null
}

export function ChatInterface({ onLocationHighlight, selectedFloatData }: ChatInterfaceProps) {
  const { t } = useApp()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content:
        "🌊 Welcome to FloatChat - Advanced ARGO Data Intelligence System!\n\nI can help you explore comprehensive oceanographic data using natural language queries. Try asking:\n\n• 'Show me salinity profiles near the equator in March 2023'\n• 'Compare BGC parameters in the Arabian Sea for the last 6 months'\n• 'What are the nearest ARGO floats to this location?'\n• 'Display temperature-depth profiles for Bay of Bengal'\n\nPowered by RAG (Retrieval-Augmented Generation) with real ARGO NetCDF data processing.\n\nClick on any ARGO float dot on the map to see detailed data!",
      sender: "assistant",
      timestamp: new Date(),
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [showScrollButton, setShowScrollButton] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    const scrollViewport = scrollAreaRef.current?.querySelector("[data-radix-scroll-area-viewport]")
    if (!scrollViewport) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = scrollViewport
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100
      setShowScrollButton(!isNearBottom)
    }

    scrollViewport.addEventListener("scroll", handleScroll)
    return () => scrollViewport.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    if (selectedFloatData) {
      const floatMessage: Message = {
        id: `float_${Date.now()}`,
        content: `📍 ARGO Float Data Selected from Map`,
        sender: "assistant",
        timestamp: new Date(),
        location: {
          lat: selectedFloatData.lat,
          lng: selectedFloatData.lng,
          name: selectedFloatData.location,
        },
        data: {
          type: "card",
          title: `${selectedFloatData.location} - Platform ${selectedFloatData.platformNumber}`,
          content: [
            { label: "Platform Number", value: selectedFloatData.platformNumber, icon: "database" },
            { label: "Temperature", value: `${selectedFloatData.temperature.toFixed(1)}°C`, icon: "thermometer" },
            { label: "Salinity", value: `${selectedFloatData.salinity.toFixed(2)} PSU`, icon: "droplets" },
            { label: "Depth", value: `${selectedFloatData.depth.toFixed(0)}m`, icon: "map-pin" },
            { label: "Status", value: selectedFloatData.status, icon: "status" },
            { label: "Cycle", value: `#${selectedFloatData.cycle}`, icon: "cycle" },
            {
              label: "Coordinates",
              value: `${selectedFloatData.lat.toFixed(4)}°, ${selectedFloatData.lng.toFixed(4)}°`,
              icon: "map-pin",
            },
            { label: "Last Update", value: new Date(selectedFloatData.lastUpdate).toLocaleString(), icon: "clock" },
          ],
        },
        metadata: {
          processingTime: 50,
          dataSource: "Real-time ARGO Network",
          queryType: "Map Selection",
        },
      }

      setMessages((prev) => [...prev, floatMessage])
    }
  }, [selectedFloatData])

  const scrollToBottom = () => {
    const scrollViewport = scrollAreaRef.current?.querySelector("[data-radix-scroll-area-viewport]")
    if (scrollViewport) {
      scrollViewport.scrollTop = scrollViewport.scrollHeight
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data)
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" })
        await processVoiceInput(audioBlob)
        stream.getTracks().forEach((track) => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (error) {
      console.error("Error starting recording:", error)
      alert("Unable to access microphone. Please check permissions.")
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const processVoiceInput = async (audioBlob: Blob) => {
    try {
      const mockTranscriptions = [
        "Show me temperature data",
        "What floats are in the Arabian Sea?",
        "Display salinity levels",
        "Show network status",
        "Temperature in Bay of Bengal",
      ]

      const transcription = mockTranscriptions[Math.floor(Math.random() * mockTranscriptions.length)]
      setInputValue(transcription)

      setTimeout(() => {
        handleSendMessage(transcription)
      }, 500)
    } catch (error) {
      console.error("Error processing voice input:", error)
    }
  }

  const generateResponse = async (userMessage: string): Promise<Message> => {
    const message = userMessage.toLowerCase()

    try {
      // Use RAG processor for complex queries
      if (
        message.includes("profile") ||
        message.includes("compare") ||
        message.includes("bgc") ||
        message.includes("near") ||
        message.includes("equator") ||
        message.includes("month") ||
        message.includes("depth") ||
        message.includes("oxygen") ||
        message.includes("ph")
      ) {
        const response = await fetch("/api/argo-rag", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: userMessage }),
        })

        const ragResult = await response.json()

        if (ragResult.success) {
          const profiles = ragResult.data
          const context = ragResult.context

          // Generate comprehensive response based on query intent
          let responseContent = ""
          let visualizationData: any = null

          if (context.intent === "profile") {
            responseContent = `Found ${profiles.length} ARGO profiles matching your query. Here's the comprehensive analysis:`

            // Create depth-profile visualization data
            visualizationData = {
              type: "depth-profile",
              title: `${context.parameters.join(" & ").toUpperCase()} Depth Profiles`,
              profiles: profiles.slice(0, 5).map((p: any) => ({
                id: p.platformNumber,
                location: `${p.lat.toFixed(2)}°N, ${p.lng.toFixed(2)}°E`,
                data: p.measurements.depth.map((depth: number, i: number) => ({
                  depth,
                  temperature: p.measurements.temperature[i],
                  salinity: p.measurements.salinity[i],
                  oxygen: p.measurements.oxygen?.[i],
                  ph: p.measurements.ph?.[i],
                })),
              })),
            }
          } else if (context.intent === "comparison") {
            responseContent = `Comparative analysis of ${context.parameters.join(" vs ")} across ${profiles.length} ARGO profiles:`

            visualizationData = {
              type: "comparison",
              title: "Parameter Comparison Analysis",
              data: profiles.map((p: any) => ({
                platform: p.platformNumber,
                location: p.lat > 0 ? `${p.lat.toFixed(1)}°N` : `${Math.abs(p.lat).toFixed(1)}°S`,
                temperature: p.measurements.temperature[0],
                salinity: p.measurements.salinity[0],
                oxygen: p.measurements.oxygen?.[0],
                date: new Date(p.date).toLocaleDateString(),
              })),
            }
          } else {
            responseContent = `Analysis complete for ${profiles.length} ARGO profiles. Data processed using advanced RAG pipeline.`

            visualizationData = {
              type: "summary",
              title: "ARGO Data Summary",
              stats: {
                totalProfiles: profiles.length,
                avgTemperature:
                  profiles.reduce((sum: number, p: any) => sum + p.measurements.temperature[0], 0) / profiles.length,
                avgSalinity:
                  profiles.reduce((sum: number, p: any) => sum + p.measurements.salinity[0], 0) / profiles.length,
                depthRange: [0, Math.max(...profiles.flatMap((p: any) => p.measurements.depth))],
                institutions: [...new Set(profiles.map((p: any) => p.metadata.institution))],
              },
            }
          }

          return {
            id: (Date.now() + 1).toString(),
            content: responseContent,
            sender: "assistant",
            timestamp: new Date(),
            data: visualizationData,
            metadata: {
              processingTime: ragResult.metadata.processingTime,
              dataSource: ragResult.metadata.dataSource,
              queryType: ragResult.metadata.queryType,
              sqlQuery: ragResult.sqlQuery,
            },
          }
        }
      }

      if (message.includes("temperature") || message.includes("temp")) {
        const response = await fetch("/api/argo-data?type=temperature")
        const data = await response.json()

        return {
          id: (Date.now() + 1).toString(),
          content: `Here's the current temperature data from ${data.data.length} ARGO floats. Data sourced from the global ARGO repository and Indian Ocean network:`,
          sender: "assistant",
          timestamp: new Date(),
          data: {
            type: "table",
            title: "Real-time Ocean Temperature Data",
            headers: ["Platform ID", "Location", "Temperature", "Depth", "Coordinates", "Last Update"],
            rows: data.data.map((d: any) => [
              d.platformNumber,
              d.location,
              `${d.temperature}°C`,
              `${d.depth}m`,
              `${d.coordinates[0].toFixed(2)}, ${d.coordinates[1].toFixed(2)}`,
              new Date(d.lastUpdate).toLocaleDateString(),
            ]),
          },
        }
      }

      if (message.includes("salinity") || message.includes("salt")) {
        const response = await fetch("/api/argo-data?type=salinity")
        const data = await response.json()

        return {
          id: (Date.now() + 1).toString(),
          content: `Current salinity measurements from the ARGO float network (${data.data.length} active floats):`,
          sender: "assistant",
          timestamp: new Date(),
          data: {
            type: "table",
            title: "Real-time Ocean Salinity Data",
            headers: ["Platform ID", "Location", "Salinity", "Temperature", "Coordinates", "Last Update"],
            rows: data.data.map((d: any) => [
              d.platformNumber,
              d.location,
              `${d.salinity} PSU`,
              `${d.temperature}°C`,
              `${d.coordinates[0].toFixed(2)}, ${d.coordinates[1].toFixed(2)}`,
              new Date(d.lastUpdate).toLocaleDateString(),
            ]),
          },
        }
      }

      const locationQueries = ["arabian sea", "bay of bengal", "indian ocean", "pacific", "atlantic", "mediterranean"]
      const foundLocation = locationQueries.find((loc) => message.includes(loc))

      if (foundLocation) {
        const response = await fetch(`/api/argo-data?type=floats&location=${encodeURIComponent(foundLocation)}`)
        const data = await response.json()

        if (data.data.length > 0) {
          const float = data.data[0]
          return {
            id: (Date.now() + 1).toString(),
            content: `Found ${data.data.length} ARGO float(s) in the ${foundLocation}. Here's detailed data for the most recent:`,
            sender: "assistant",
            timestamp: new Date(),
            location: { lat: float.lat, lng: float.lng, name: float.location },
            data: {
              type: "card",
              title: `${float.location} - Platform ${float.platformNumber}`,
              content: [
                { label: "Temperature", value: `${float.temperature}°C`, icon: "thermometer" },
                { label: "Salinity", value: `${float.salinity} PSU`, icon: "droplets" },
                { label: "Depth", value: `${float.depth}m`, icon: "map-pin" },
                { label: "Status", value: float.status, icon: "status" },
                { label: "Cycle", value: `#${float.cycle}`, icon: "cycle" },
                { label: "Last Update", value: new Date(float.lastUpdate).toLocaleString(), icon: "clock" },
              ],
            },
          }
        }
      }

      if (message.includes("status") || message.includes("active") || message.includes("maintenance")) {
        const response = await fetch("/api/argo-data?type=status")
        const data = await response.json()

        return {
          id: (Date.now() + 1).toString(),
          content: `Current status of ${data.data.length} ARGO floats in the global network:`,
          sender: "assistant",
          timestamp: new Date(),
          data: {
            type: "table",
            title: "ARGO Float Network Status",
            headers: ["Platform ID", "Location", "Status", "Cycle", "Coordinates", "Last Update"],
            rows: data.data.map((d: any) => [
              d.id,
              d.location,
              d.status,
              `#${d.cycle}`,
              `${d.coordinates[0].toFixed(4)}, ${d.coordinates[1].toFixed(4)}`,
              new Date(d.lastUpdate).toLocaleDateString(),
            ]),
          },
        }
      }

      return {
        id: (Date.now() + 1).toString(),
        content:
          "I can help you explore comprehensive ARGO data using advanced RAG processing. Try queries like:\n\n• 'Show me salinity profiles near the equator in March 2023'\n• 'Compare temperature and oxygen in the Arabian Sea'\n• 'Display BGC parameters for Bay of Bengal floats'\n• 'What's the depth distribution of active floats?'",
        sender: "assistant",
        timestamp: new Date(),
      }
    } catch (error) {
      console.error("Error generating response:", error)
      return {
        id: (Date.now() + 1).toString(),
        content:
          "Sorry, I'm having trouble processing your query. The RAG system may be temporarily unavailable. Please try a simpler query or try again in a moment.",
        sender: "assistant",
        timestamp: new Date(),
      }
    }
  }

  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || inputValue
    if (!textToSend.trim() || isLoading) return

    const newMessage: Message = {
      id: Date.now().toString(),
      content: textToSend,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, newMessage])
    setInputValue("")
    setIsLoading(true)

    try {
      const assistantMessage = await generateResponse(textToSend)
      setMessages((prev) => [...prev, assistantMessage])

      if (assistantMessage.location) {
        onLocationHighlight?.(assistantMessage.location)
      }
    } catch (error) {
      console.error("Error handling message:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSend = () => handleSendMessage()

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const generateSummary = async () => {
    setIsLoading(true)

    try {
      // Extract all ARGO data from messages
      const argoData = messages
        .filter((msg) => msg.data && (msg.data.type === "card" || msg.data.type === "table"))
        .map((msg) => ({
          type: msg.data.type,
          content: msg.data,
          timestamp: msg.timestamp,
          location: msg.location,
        }))

      // Extract all queries and responses
      const conversations = messages
        .filter((msg) => msg.sender === "user")
        .map((msg) => ({
          query: msg.content,
          timestamp: msg.timestamp,
        }))

      // Generate comprehensive summary
      const summaryContent = `
📊 **FloatChat Session Summary**

**Session Overview:**
• Total Messages: ${messages.length}
• User Queries: ${conversations.length}
• ARGO Data Points: ${argoData.length}
• Session Duration: ${Math.round((new Date().getTime() - messages[0].timestamp.getTime()) / (1000 * 60))} minutes

**Key Queries Analyzed:**
${conversations
  .slice(-5)
  .map((conv, i) => `${i + 1}. ${conv.query}`)
  .join("\n")}

**ARGO Data Summary:**
${
  argoData.length > 0
    ? `
• Platforms Analyzed: ${[...new Set(argoData.map((d) => d.content.title?.split(" - Platform ")[1]?.split(" ")[0]).filter(Boolean))].length}
• Locations Covered: ${[...new Set(argoData.map((d) => d.location?.name).filter(Boolean))].join(", ")}
• Data Types: ${[...new Set(argoData.map((d) => d.type))].join(", ")}
`
    : "No specific ARGO data analyzed in this session."
}

**Oceanographic Insights:**
• Primary focus areas: Temperature and salinity measurements
• Geographic coverage: Global ARGO network with emphasis on Indian Ocean
• Data processing: Advanced RAG pipeline with real-time NetCDF processing
• Visualization types: Depth profiles, comparative analysis, and tabular data

**System Performance:**
• RAG Processing: Advanced natural language to SQL translation
• Data Sources: Real-time ARGO repository and Indian Ocean network
• Interactive Features: Map integration with coordinate display and float selection

This summary represents your comprehensive exploration of oceanographic data through the FloatChat intelligence system.`

      const summaryMessage: Message = {
        id: `summary_${Date.now()}`,
        content: summaryContent,
        sender: "assistant",
        timestamp: new Date(),
        data: {
          type: "summary-report",
          title: "FloatChat Session Summary",
          stats: {
            totalMessages: messages.length,
            userQueries: conversations.length,
            argoDataPoints: argoData.length,
            sessionDuration: Math.round((new Date().getTime() - messages[0].timestamp.getTime()) / (1000 * 60)),
            platformsAnalyzed: [
              ...new Set(argoData.map((d) => d.content.title?.split(" - Platform ")[1]?.split(" ")[0]).filter(Boolean)),
            ].length,
            locationsCount: [...new Set(argoData.map((d) => d.location?.name).filter(Boolean))].length,
          },
        },
        metadata: {
          processingTime: 150,
          dataSource: "Chat Session Analysis",
          queryType: "Summary Generation",
        },
      }

      setMessages((prev) => [...prev, summaryMessage])
    } catch (error) {
      console.error("Error generating summary:", error)
      const errorMessage: Message = {
        id: `summary_error_${Date.now()}`,
        content: "Sorry, I encountered an error while generating the session summary. Please try again.",
        sender: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const renderMessageContent = (message: Message) => {
    if (!message.data) {
      return (
        <div className="space-y-2">
          <div className="whitespace-pre-line">{message.content}</div>
          {message.metadata && (
            <div className="text-xs text-muted-foreground bg-muted/50 rounded p-2 space-y-1">
              <div className="flex items-center gap-2">
                <Zap className="h-3 w-3" />
                <span>Processing Time: {message.metadata.processingTime?.toFixed(0)}ms</span>
              </div>
              {message.metadata.queryType && (
                <div className="flex items-center gap-2">
                  <Database className="h-3 w-3" />
                  <span>Query Type: {message.metadata.queryType}</span>
                </div>
              )}
              {message.metadata.dataSource && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-3 w-3" />
                  <span>Source: {message.metadata.dataSource}</span>
                </div>
              )}
              {message.metadata.sqlQuery && (
                <div className="text-xs font-mono bg-background rounded p-1 mt-1">{message.metadata.sqlQuery}</div>
              )}
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="space-y-3">
        <div className="whitespace-pre-line">{message.content}</div>

        {message.data.type === "depth-profile" && (
          <Card className="w-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                {message.data.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-4">
                {message.data.profiles.map((profile: any, index: number) => (
                  <div key={index} className="border rounded-lg p-3">
                    <div className="text-sm font-medium mb-2">
                      Platform {profile.id} - {profile.location}
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div className="text-center">
                        <div className="text-muted-foreground">Surface Temp</div>
                        <div className="font-medium">{profile.data[0]?.temperature?.toFixed(1)}°C</div>
                      </div>
                      <div className="text-center">
                        <div className="text-muted-foreground">Surface Sal</div>
                        <div className="font-medium">{profile.data[0]?.salinity?.toFixed(2)} PSU</div>
                      </div>
                      <div className="text-center">
                        <div className="text-muted-foreground">Max Depth</div>
                        <div className="font-medium">{Math.max(...profile.data.map((d: any) => d.depth))}m</div>
                      </div>
                      <div className="text-center">
                        <div className="text-muted-foreground">Data Points</div>
                        <div className="font-medium">{profile.data.length}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {message.data.type === "comparison" && (
          <Card className="w-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">{message.data.title}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Platform</TableHead>
                      <TableHead className="text-xs">Location</TableHead>
                      <TableHead className="text-xs">Temperature</TableHead>
                      <TableHead className="text-xs">Salinity</TableHead>
                      <TableHead className="text-xs">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {message.data.data.slice(0, 10).map((row: any, index: number) => (
                      <TableRow key={index} className="text-xs">
                        <TableCell className="py-2">{row.platform}</TableCell>
                        <TableCell className="py-2">{row.location}</TableCell>
                        <TableCell className="py-2">{row.temperature?.toFixed(1)}°C</TableCell>
                        <TableCell className="py-2">{row.salinity?.toFixed(2)} PSU</TableCell>
                        <TableCell className="py-2">{row.date}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {message.data.type === "summary" && (
          <Card className="w-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">{message.data.title}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <Database className="h-4 w-4 text-blue-500" />
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">Total Profiles</div>
                    <div className="text-sm font-medium">{message.data.stats.totalProfiles}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <Thermometer className="h-4 w-4 text-red-500" />
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">Avg Temperature</div>
                    <div className="text-sm font-medium">{message.data.stats.avgTemperature?.toFixed(1)}°C</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <Droplets className="h-4 w-4 text-green-500" />
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">Avg Salinity</div>
                    <div className="text-sm font-medium">{message.data.stats.avgSalinity?.toFixed(2)} PSU</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <MapPin className="h-4 w-4 text-purple-500" />
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">Max Depth</div>
                    <div className="text-sm font-medium">{message.data.stats.depthRange[1]}m</div>
                  </div>
                </div>
              </div>
              <div className="mt-3 text-xs text-muted-foreground">
                <strong>Institutions:</strong> {message.data.stats.institutions.join(", ")}
              </div>
            </CardContent>
          </Card>
        )}

        {message.data.type === "table" && (
          <Card className="w-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">{message.data.title}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {message.data.headers.map((header: string, index: number) => (
                        <TableHead key={index} className="text-xs font-medium">
                          {header}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {message.data.rows.map((row: string[], rowIndex: number) => (
                      <TableRow key={rowIndex} className="text-xs">
                        {row.map((cell: string, cellIndex: number) => (
                          <TableCell key={cellIndex} className="py-2">
                            {cell}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {message.data.type === "card" && (
          <Card className="w-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                {message.data.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-2 gap-3">
                {message.data.content.map((item: any, index: number) => (
                  <div key={index} className="flex items-center gap-2 p-2 bg-muted rounded-md">
                    {item.icon === "thermometer" && <Thermometer className="h-4 w-4 text-red-500" />}
                    {item.icon === "droplets" && <Droplets className="h-4 w-4 text-blue-500" />}
                    {item.icon === "map-pin" && <MapPin className="h-4 w-4 text-green-500" />}
                    {item.icon === "database" && <Database className="h-4 w-4 text-purple-500" />}
                    {(item.icon === "status" || item.icon === "cycle" || item.icon === "clock") && (
                      <Zap className="h-4 w-4 text-orange-500" />
                    )}
                    <div className="flex-1">
                      <div className="text-xs text-muted-foreground">{item.label}</div>
                      <div className="text-sm font-medium">{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {message.data.type === "summary-report" && (
          <Card className="w-full border-2 border-blue-200 dark:border-blue-800">
            <CardHeader className="pb-3 bg-blue-50 dark:bg-blue-950/50">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-600" />
                {message.data.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-950/50 dark:to-blue-900/50 rounded-lg">
                  <Database className="h-5 w-5 text-blue-600" />
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">Total Messages</div>
                    <div className="text-lg font-bold text-blue-600">{message.data.stats.totalMessages}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-green-50 to-green-100 dark:from-green-950/50 dark:to-green-900/50 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-green-600" />
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">ARGO Data Points</div>
                    <div className="text-lg font-bold text-green-600">{message.data.stats.argoDataPoints}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-950/50 dark:to-purple-900/50 rounded-lg">
                  <MapPin className="h-5 w-5 text-purple-600" />
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">Platforms</div>
                    <div className="text-lg font-bold text-purple-600">{message.data.stats.platformsAnalyzed}</div>
                  </div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                Session Duration: {message.data.stats.sessionDuration} minutes • Locations:{" "}
                {message.data.stats.locationsCount} unique areas analyzed
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col relative">
      <ScrollArea className="flex-1 min-h-0" ref={scrollAreaRef}>
        <div className="p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn("flex w-full", message.sender === "user" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-lg px-4 py-3 text-sm break-words",
                  message.sender === "user" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {renderMessageContent(message)}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted text-muted-foreground rounded-lg px-4 py-3 text-sm flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing ARGO data with RAG pipeline...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {showScrollButton && (
        <Button
          variant="outline"
          size="sm"
          className="absolute bottom-20 right-6 rounded-full shadow-lg z-10 bg-background/80 backdrop-blur-sm"
          onClick={scrollToBottom}
        >
          <ChevronDown className="h-4 w-4" />
        </Button>
      )}

      <div className="border-t p-4 bg-background/95 backdrop-blur-sm">
        <div className="flex justify-center mb-3">
          <Button
            variant="outline"
            size="sm"
            onClick={generateSummary}
            disabled={isLoading || messages.length <= 1}
            className="gap-2 text-xs bg-transparent"
          >
            <FileText className="h-3 w-3" />
            Summarize Session Data
          </Button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about ARGO data: 'Show salinity profiles near equator in March 2023'"
              className="pr-12"
              disabled={isLoading}
            />
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 p-0",
                isRecording && "bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400",
              )}
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isLoading}
            >
              {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>
          </div>
          <Button onClick={handleSend} size="sm" className="gap-2" disabled={isLoading || !inputValue.trim()}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {t("send")}
          </Button>
        </div>

        {isRecording && (
          <div className="mt-2 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            Recording... Click the microphone to stop
          </div>
        )}
      </div>
    </div>
  )
}
