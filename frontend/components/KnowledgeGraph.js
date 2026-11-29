import { useEffect, useRef, useState } from 'react'
import { meetingsApi as api } from '@/lib/api'
import { Loader2 } from 'lucide-react'
import 'vis-network/styles/vis-network.css'

export default function KnowledgeGraph({ meetingId }) {
  const [data, setData] = useState({ nodes: [], edges: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const ref = useRef(null)
  const networkRef = useRef(null)

  // Fetch graph data whenever the meeting changes.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    api
      .graph(meetingId)
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch((err) => {
        if (!cancelled)
          setError(err.message || 'Failed to load knowledge graph data')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [meetingId])

  // Initialize (or re-initialize) vis-network only when data, container and
  // dimensions are available. Destroys any previous instance first so switching
  // meetings never leaves a stale graph behind.
  useEffect(() => {
    let cancelled = false
    let network = null
    let resizeHandler = null
    let fitFrame = null

    // Destroy any previous network instance before creating a new one.
    if (networkRef.current) {
      networkRef.current.destroy()
      networkRef.current = null
    }

    // Do not render a graph while loading, on error, or when there is no data
    // or no container element with dimensions.
    if (!loading && !error && ref.current && data.nodes.length) {
      const initializeNetwork = async () => {
        try {
          // Network lives in vis-network; DataSet lives in its peer dependency vis-data.
          const [modNetwork, modData] = await Promise.all([
            import('vis-network'),
            import('vis-data'),
          ])
          // Normalize ESM/CJS interop for Next.js.
          const Network = modNetwork.Network || modNetwork.default?.Network
          const DataSet = modData.DataSet || modData.default?.DataSet

          if (!Network || !DataSet) {
            throw new Error('vis-network Network or vis-data DataSet exports are unavailable')
          }
          if (cancelled || !ref.current) return

          const nodes = new DataSet(
            data.nodes.map((n) => ({
              ...n,
              title: `${n.group.toUpperCase()}: ${n.label}`,
              color: n.color || '#64748b',
              // Force long labels to wrap so they don't collide with neighbors.
              widthConstraint: { maximum: 200 },
            }))
          )
          // Relationship labels are shown on edge hover via title, not permanently,
          // to prevent label crowding near the central meeting node.
          const edges = new DataSet(
            data.edges.map((e) => ({
              ...e,
              title: e.label || '',
            }))
          )

          network = new Network(ref.current, { nodes, edges }, {
            nodes: {
              shape: 'dot',
              size: 16,
              font: {
                size: 12,
                color: '#1e293b',
                strokeWidth: 2,
                strokeColor: '#ffffff',
                multi: true,
              },
              margin: { top: 10, right: 10, bottom: 10, left: 10 },
              borderWidth: 2,
              shadow: { enabled: true, color: 'rgba(0,0,0,0.15)', size: 8, x: 0, y: 2 },
            },
            edges: {
              arrows: 'to',
              smooth: { type: 'cubicBezier', roundness: 0.2 },
              color: { inherit: false },
              selectionWidth: 2,
            },
            physics: {
              enabled: true,
              solver: 'forceAtlas2Based',
              stabilization: {
                iterations: 600,
                updateInterval: 25,
                fit: true,
              },
              forceAtlas2Based: {
                gravitationalConstant: -70,
                centralGravity: 0.005,
                springLength: 220,
                springConstant: 0.04,
                damping: 0.9,
                avoidOverlap: 0.85,
              },
              maxVelocity: 50,
              minVelocity: 0.75,
            },
            interaction: {
              hover: true,
              tooltipDelay: 150,
              dragNodes: true,
              selectConnectedEdges: true,
              selectable: true,
              hoverConnectedEdges: true,
              zoomView: true,
              dragView: true,
              navigationButtons: false,
              keyboard: {
                enabled: true,
                speed: { x: 15, y: 15, zoom: 0.05 },
                bindToWindow: true,
              },
            },
            layout: {
              improvedLayout: true,
              randomSeed: 42,
            },
          })

          networkRef.current = network

          const fitToView = () => {
            if (networkRef.current !== network || !ref.current?.isConnected) return
            if (fitFrame !== null) cancelAnimationFrame(fitFrame)
            fitFrame = requestAnimationFrame(() => {
              if (
                networkRef.current !== network ||
                !ref.current?.isConnected ||
                !ref.current.clientWidth ||
                !ref.current.clientHeight
              ) {
                return
              }
              try {
                network.fit({ padding: 50 })
                network.redraw()
              } catch (err) {
                console.error(err)
                setError(err.message || 'Failed to fit knowledge graph')
              }
            })
          }

          network.on('stabilizationIterationsDone', fitToView)
          resizeHandler = fitToView
          window.addEventListener('resize', resizeHandler)
          fitToView()
        } catch (err) {
          if (!cancelled) {
            console.error(err)
            setError(err.message || 'Failed to render knowledge graph')
          }
        }
      }

      initializeNetwork()
    }

    return () => {
      cancelled = true
      if (fitFrame !== null) cancelAnimationFrame(fitFrame)
      if (resizeHandler) window.removeEventListener('resize', resizeHandler)
      if (network) {
        if (networkRef.current === network) networkRef.current = null
        network.destroy()
      }
    }
  }, [data, loading, error])

  if (loading) {
    return (
      <div className="min-h-[600px] h-[700px] max-h-[90vh] flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-[600px] h-[700px] max-h-[90vh] flex flex-col items-center justify-center text-slate-500">
        <p className="mb-2">Unable to render knowledge graph</p>
        <p className="text-xs">{error}</p>
      </div>
    )
  }

  if (!data.nodes.length) {
    return (
      <div className="min-h-[600px] h-[700px] max-h-[90vh] flex flex-col items-center justify-center text-slate-500">
        <p className="mb-2">No graph data available</p>
        <p className="text-xs">Load a meeting to view its knowledge graph.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-[600px] h-[700px] max-h-[90vh]">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Knowledge Graph</h2>
        <p className="text-xs text-slate-500 bg-white px-3 py-1 rounded border border-slate-200">
          {data.nodes.length} entities · {data.edges.length} relationships
        </p>
      </div>
      <div ref={ref} className="flex-1 w-full min-h-[400px] border border-slate-200 rounded-lg bg-white" />
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-indigo-600" /> Meeting
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-emerald-500" /> Person
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-amber-500" /> Decision
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-purple-500" /> Topic
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-rose-500" /> Action item
        </span>
      </div>
    </div>
  )
}