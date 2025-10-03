import { useState, useEffect } from 'react'
import { Search, Sparkles, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function parseApiUrl(url: string): { baseUrl: string; authHeader?: string } {
  try {
    const urlObj = new URL(url)
    if (urlObj.username && urlObj.password) {
      const credentials = btoa(`${urlObj.username}:${urlObj.password}`)
      const baseUrl = `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`
      return {
        baseUrl: baseUrl.replace(/\/$/, ''),
        authHeader: `Basic ${credentials}`
      }
    }
    return { baseUrl: url.replace(/\/$/, '') }
  } catch {
    return { baseUrl: url.replace(/\/$/, '') }
  }
}

const { baseUrl: API_URL, authHeader: AUTH_HEADER } = parseApiUrl(rawApiUrl)

interface SearchResult {
  filename: string
  score: number
  url: string
}

interface SearchResponse {
  results: SearchResult[]
  query: string
}

function App() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [totalGifs, setTotalGifs] = useState<number | null>(null)

  useEffect(() => {
    const headers: HeadersInit = {}
    if (AUTH_HEADER) headers['Authorization'] = AUTH_HEADER
    
    fetch(`${API_URL}/`, { headers })
      .then(res => res.json())
      .then(data => setTotalGifs(data.total_gifs))
      .catch(err => console.error('Failed to fetch total GIFs:', err))
  }, [])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return

    setLoading(true)
    try {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      }
      if (AUTH_HEADER) headers['Authorization'] = AUTH_HEADER

      const response = await fetch(`${API_URL}/search`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ query, k: 40 }),
      })

      if (!response.ok) throw new Error('Search failed')
      
      const data: SearchResponse = await response.json()
      setResults(data.results)
    } catch (error) {
      console.error('Search error:', error)
      alert('Search failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 text-white">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <header className="text-center mb-12 space-y-4">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sparkles className="w-8 h-8 text-yellow-300 animate-pulse" />
            <h1 className="text-6xl font-black tracking-tight bg-gradient-to-r from-yellow-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent pixel-text">
              GEOCITIES 88×31
            </h1>
            <Sparkles className="w-8 h-8 text-yellow-300 animate-pulse" />
          </div>
          <p className="text-xl text-cyan-200 font-mono">
            🔮 Semantic Search for the Lost Web 🔮
          </p>
          {totalGifs && (
            <p className="text-sm text-gray-300 font-mono">
              Searching through {totalGifs.toLocaleString()} geocities buttons
            </p>
          )}
        </header>

        <form onSubmit={handleSearch} className="mb-12 max-w-3xl mx-auto">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 rounded-lg blur opacity-50"></div>
            <div className="relative bg-gray-900/90 backdrop-blur-sm border-4 border-cyan-400 rounded-lg p-6 shadow-2xl">
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Try: 'dancing cat', 'under construction', 'email me', 'cool graphics'..."
                    className="w-full pl-11 pr-4 py-6 text-lg bg-gray-800 border-2 border-gray-600 text-white placeholder-gray-400 rounded font-mono focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400"
                    disabled={loading}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="px-8 py-6 text-lg font-bold bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 border-2 border-white shadow-lg transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    'SEARCH'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>

        {results.length > 0 && (
          <div className="space-y-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-300 font-mono">
                ✨ Found {results.length} results ✨
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {results.map((result, idx) => (
                <div
                  key={`${result.filename}-${idx}`}
                  className="group relative bg-gray-800/80 backdrop-blur-sm border-2 border-gray-600 rounded-lg p-3 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-400/50 transition-all hover:scale-105"
                >
                  <div className="aspect-square flex items-center justify-center bg-gray-900/50 rounded mb-2 overflow-hidden">
                    <img
                      src={`${API_URL}${result.url}`}
                      alt={result.filename}
                      className="max-w-full max-h-full object-contain pixel-perfect"
                      loading="lazy"
                    />
                  </div>
                  <div className="text-xs font-mono text-gray-300 truncate group-hover:text-cyan-300 transition-colors">
                    {result.filename}
                  </div>
                  <div className="text-xs font-mono text-gray-500">
                    {(result.score * 100).toFixed(1)}% match
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && results.length === 0 && query && (
          <div className="text-center py-20">
            <p className="text-xl text-gray-400 font-mono">
              No results found. Try a different search term!
            </p>
          </div>
        )}

        {!loading && results.length === 0 && !query && (
          <div className="text-center py-20 space-y-6">
            <div className="text-6xl">🌐</div>
            <p className="text-2xl text-gray-300 font-mono">
              Search the nostalgic web of the 90s
            </p>
            <div className="flex flex-wrap gap-3 justify-center max-w-2xl mx-auto">
              {[
                'animated email',
                'under construction',
                'dancing baby',
                'visitor counter',
                'best viewed in',
                'webring',
                'guestbook',
                'flame graphics',
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setQuery(suggestion)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-600 hover:border-cyan-400 rounded font-mono text-sm transition-all hover:scale-105"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <footer className="mt-20 text-center text-gray-400 text-sm font-mono border-t-2 border-gray-700 pt-8">
          <p>
            🌟 Powered by CLIP semantic embeddings &amp; FAISS vector search 🌟
          </p>
          <p className="mt-2">
            A tribute to the wild, creative web of GeoCities
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
