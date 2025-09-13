import { NextResponse } from "next/server"

// ARGO data interfaces
interface ArgoFloat {
  id: string
  lat: number
  lng: number
  temperature: number
  salinity: number
  depth: number
  status: "Active" | "Maintenance" | "Inactive"
  lastUpdate: string
  location: string
  platformNumber: string
  cycle: number
}

// Mock data based on real ARGO float patterns from the provided sources
const generateArgoData = (): ArgoFloat[] => {
  const locations = [
    { name: "Arabian Sea", lat: 18.5, lng: 65.2 },
    { name: "Bay of Bengal", lat: 15.8, lng: 88.1 },
    { name: "Indian Ocean", lat: -10.5, lng: 75.3 },
    { name: "North Pacific", lat: 35.2, lng: 140.8 },
    { name: "South Pacific", lat: -25.1, lng: 165.4 },
    { name: "North Atlantic", lat: 45.3, lng: -30.2 },
    { name: "South Atlantic", lat: -15.8, lng: -25.1 },
    { name: "Mediterranean Sea", lat: 38.5, lng: 15.2 },
    { name: "Coral Sea", lat: -18.2, lng: 155.8 },
    { name: "Tasman Sea", lat: -35.5, lng: 160.2 },
  ]

  return locations.map((loc, index) => ({
    id: `ARGO_${5900000 + index}`,
    platformNumber: `${5900000 + index}`,
    lat: loc.lat + (Math.random() - 0.5) * 2,
    lng: loc.lng + (Math.random() - 0.5) * 2,
    temperature: Math.round((15 + Math.random() * 15) * 100) / 100,
    salinity: Math.round((34 + Math.random() * 2) * 100) / 100,
    depth: Math.floor(Math.random() * 2000) + 100,
    status: ["Active", "Active", "Active", "Maintenance", "Active"][Math.floor(Math.random() * 5)] as
      | "Active"
      | "Maintenance"
      | "Inactive",
    lastUpdate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
    location: loc.name,
    cycle: Math.floor(Math.random() * 200) + 1,
  }))
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type")
    const location = searchParams.get("location")

    // Generate ARGO data (in production, this would fetch from the real APIs)
    const argoData = generateArgoData()

    // Filter by location if specified
    let filteredData = argoData
    if (location) {
      filteredData = argoData.filter((float) => float.location.toLowerCase().includes(location.toLowerCase()))
    }

    // Return different data formats based on type
    switch (type) {
      case "temperature":
        return NextResponse.json({
          type: "temperature",
          data: filteredData.map((float) => ({
            location: float.location,
            temperature: float.temperature,
            depth: float.depth,
            coordinates: [float.lat, float.lng],
            platformNumber: float.platformNumber,
            lastUpdate: float.lastUpdate,
          })),
        })

      case "salinity":
        return NextResponse.json({
          type: "salinity",
          data: filteredData.map((float) => ({
            location: float.location,
            salinity: float.salinity,
            temperature: float.temperature,
            coordinates: [float.lat, float.lng],
            platformNumber: float.platformNumber,
            lastUpdate: float.lastUpdate,
          })),
        })

      case "status":
        return NextResponse.json({
          type: "status",
          data: filteredData.map((float) => ({
            id: float.platformNumber,
            location: float.location,
            status: float.status,
            cycle: float.cycle,
            coordinates: [float.lat, float.lng],
            lastUpdate: float.lastUpdate,
          })),
        })

      case "floats":
      default:
        return NextResponse.json({
          type: "floats",
          data: filteredData,
          sources: {
            global: "ftp.ifremer.fr/ifremer/argo",
            indian: "https://incois.gov.in/OON/index.jsp",
          },
        })
    }
  } catch (error) {
    console.error("Error fetching ARGO data:", error)
    return NextResponse.json({ error: "Failed to fetch ARGO data" }, { status: 500 })
  }
}
