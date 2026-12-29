import {readFile} from 'node:fs/promises'
import {createAeris} from './aeris.mjs'
const api=createAeris(process.argv[2])
const {ui}=JSON.parse(await readFile('examples/bedroom.json','utf8'))
let s=await api.create(ui)
try {
  s=await api.event(s,600)
  const d=structuredClone(s.ui)
  d.devices.ac=false
  s=await api.event(s,600,d)
  const preview=await api.analyze(s)
  if(s.current.power_W!==160 || !preview.recommended) throw Error('Unexpected response')
  console.log('PASS',s.current.power_W,preview.recommended)
} finally { await api.remove(s) }
