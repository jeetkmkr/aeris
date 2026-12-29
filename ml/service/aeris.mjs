export function createAeris(base = 'http://127.0.0.1:8000') {
  const tokens = new Map()
  async function send(path, method = 'GET', body, signal) {
    const id=path.split('/')[3]
    const headers=body ? {'Content-Type':'application/json'} : {}
    if(tokens.has(id)) headers.Authorization='Bearer '+tokens.get(id)
    const response = await fetch(base.replace(/\/$/, '') + path, {
      method, signal,
      headers,
      body: body ? JSON.stringify(body) : undefined
    })
    const data = await response.json()
    if (!response.ok) throw Object.assign(new Error(JSON.stringify(data.detail)), {status:response.status, detail:data.detail})
    if(data.token) tokens.set(data.id,data.token)
    if(method==='DELETE') tokens.delete(id)
    return data
  }
  const room = state => '/v2/rooms/' + encodeURIComponent(state.id)
  return {
    health: () => send('/health'),
    create: (ui, pressure_hPa=1013.25) => send('/v2/rooms','POST',{ui,pressure_hPa}),
    read: s => send(room(s)),
    event: (s,at_seconds,ui) => send(room(s)+'/event','POST',{revision:s.revision,at_seconds,ui}),
    analyze: (s,signal,priority="energy") => send(room(s)+'/analyze','POST',{revision:s.revision,priority},signal),
    approve: (s,analysis) => {
      if (analysis.id!==s.id || analysis.revision!==s.revision || !analysis.recommended)
        throw new Error('Refresh the recommendation first')
      return send(room(s)+'/approve','POST',{revision:analysis.revision,action:analysis.recommended,priority:analysis.priority})
    },
    remove: s => send(room(s),'DELETE')
  }
}
