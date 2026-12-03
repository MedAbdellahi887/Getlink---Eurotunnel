import * as THREE from 'three'
import { PALETTE } from '../palette'

/**
 * Textures procédurales de La Traversée (canvas 2D, aucun fichier externe).
 * Chaque texture est créée une fois puis partagée.
 */
const cache = new Map<string, THREE.Texture>()

function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) {
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  draw(ctx)
  const tex = new THREE.CanvasTexture(c)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  cache.set(key, tex)
  return tex
}

/** Moquette de siège : fond bleu nuit tissé, motif de losanges dorés. */
export function seatFabric() {
  const tex = canvasTexture('seat', 128, 128, (ctx) => {
    ctx.fillStyle = PALETTE.carriage.seatFabric
    ctx.fillRect(0, 0, 128, 128)
    // Trame du tissu
    for (let y = 0; y < 128; y += 2) {
      ctx.fillStyle = y % 4 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)'
      ctx.fillRect(0, y, 128, 1)
    }
    for (let x = 0; x < 128; x += 3) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)'
      ctx.fillRect(x, 0, 1, 128)
    }
    // Motif : petits losanges en quinconce
    ctx.fillStyle = PALETTE.carriage.seatPattern
    for (let y = 8; y < 128; y += 32) {
      for (let x = 8; x < 128; x += 32) {
        const ox = (y / 32) % 2 ? 16 : 0
        ctx.save()
        ctx.translate(x + ox, y)
        ctx.rotate(Math.PI / 4)
        ctx.globalAlpha = 0.55
        ctx.fillRect(-2.5, -2.5, 5, 5)
        ctx.restore()
      }
    }
  })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

/** Dégradé radial (lueurs, halos, membrane de la Porte). */
export function radialGlow(key: string, inner: string, outer: string, stop = 0.45) {
  return canvasTexture(`glow-${key}`, 256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, inner)
    g.addColorStop(stop, outer)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  })
}

/** Membrane de la Porte : lumière blanche au centre, or vers le cadre. */
export function portalMembrane() {
  return canvasTexture('membrane', 256, 512, (ctx) => {
    const g = ctx.createRadialGradient(128, 300, 10, 128, 300, 300)
    g.addColorStop(0, 'rgba(255,252,242,1)')
    g.addColorStop(0.35, 'rgba(255,236,190,0.85)')
    g.addColorStop(0.75, 'rgba(242,198,109,0.35)')
    g.addColorStop(1, 'rgba(242,198,109,0.08)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 512)
    // Fines lignes verticales : la lumière « coule » dans l'encadrement
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = `rgba(255,255,255,${0.04 + ((x * 7) % 11) / 160})`
      ctx.fillRect(x, 0, 1, 512)
    }
  })
}

/** Reflets sur le vitrage : traits diagonaux très légers. */
export function glassStreaks() {
  return canvasTexture('glass', 512, 256, (ctx) => {
    ctx.clearRect(0, 0, 512, 256)
    const bands = [
      [60, 0.1, 40],
      [140, 0.05, 14],
      [330, 0.08, 60],
      [420, 0.04, 10],
    ]
    for (const [x, a, w] of bands) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, `rgba(255,255,255,${a})`)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.save()
      ctx.transform(1, 0, -0.6, 1, 0, 0)
      ctx.fillStyle = g
      ctx.fillRect(x, 0, w, 256)
      ctx.restore()
    }
  })
}

/** Ciel de nuit : bleu profond, horizon légèrement éclairé. */
export function nightSky() {
  return canvasTexture('sky', 16, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, PALETTE.night)
    g.addColorStop(0.62, PALETTE.night)
    g.addColorStop(0.86, PALETTE.nightHorizon)
    g.addColorStop(1, PALETTE.ground)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 16, 256)
  })
}

const serif = '"Newsreader", "Sora", Georgia, serif'
const sans = '"Sora", "Manrope", system-ui, sans-serif'

/** Décor d'une scène du passé : une planche d'archive sépia. */
export function archivePlate(key: string, year: string) {
  return canvasTexture(`archive-${key}`, 1024, 640, (ctx) => {
    const P = PALETTE.passe
    ctx.fillStyle = P.paper
    ctx.fillRect(0, 0, 1024, 640)
    // Grain du papier
    let seed = key.length * 977
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `rgba(59,42,23,${rnd() * 0.07})`
      ctx.fillRect(rnd() * 1024, rnd() * 640, 1 + rnd() * 2, 1 + rnd() * 2)
    }
    // Vignettage
    const v = ctx.createRadialGradient(512, 320, 160, 512, 320, 620)
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, 'rgba(59,42,23,0.5)')
    ctx.fillStyle = v
    ctx.fillRect(0, 0, 1024, 640)
    // Double filet et coins de la planche
    ctx.strokeStyle = 'rgba(59,42,23,0.55)'
    ctx.lineWidth = 3
    ctx.strokeRect(36, 36, 952, 568)
    ctx.lineWidth = 1
    ctx.strokeRect(50, 50, 924, 540)
    // Grande année, gravée en filigrane
    ctx.fillStyle = 'rgba(59,42,23,0.16)'
    ctx.font = `300 330px ${serif}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(year, 512, 340)
    // Lignes de registre
    ctx.strokeStyle = 'rgba(59,42,23,0.18)'
    for (let y = 520; y < 580; y += 14) {
      ctx.beginPath()
      ctx.moveTo(80, y)
      ctx.lineTo(944, y)
      ctx.stroke()
    }
  })
}

/** Décor d'une scène du futur : panneau sombre, grille et cercles de lumière. */
export function futurePanel(key: string, year: string) {
  return canvasTexture(`future-${key}`, 1024, 640, (ctx) => {
    const F = PALETTE.futur
    const bg = ctx.createLinearGradient(0, 0, 0, 640)
    bg.addColorStop(0, '#020a10') // ds-allow-hardcode : dégradé du panneau
    bg.addColorStop(1, F.panel)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 640)
    // Grille en perspective (sol)
    ctx.strokeStyle = 'rgba(47,184,230,0.28)'
    ctx.lineWidth = 1
    for (let i = -12; i <= 12; i++) {
      ctx.beginPath()
      ctx.moveTo(512 + i * 18, 380)
      ctx.lineTo(512 + i * 120, 640)
      ctx.stroke()
    }
    for (let k = 0; k < 9; k++) {
      const y = 380 + Math.pow(k / 8, 1.8) * 260
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(1024, y)
      ctx.stroke()
    }
    // Cercles concentriques derrière l'objet
    for (let r = 90; r < 330; r += 48) {
      ctx.strokeStyle = `rgba(95,225,255,${0.32 - r / 1400})`
      ctx.beginPath()
      ctx.arc(512, 300, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    const halo = ctx.createRadialGradient(512, 300, 0, 512, 300, 300)
    halo.addColorStop(0, 'rgba(95,225,255,0.28)')
    halo.addColorStop(1, 'rgba(95,225,255,0)')
    ctx.fillStyle = halo
    ctx.fillRect(0, 0, 1024, 640)
    // Année, en capitales fines
    ctx.fillStyle = 'rgba(191,244,255,0.22)'
    ctx.font = `200 260px ${sans}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(year, 512, 300)
    // Lignes de balayage
    for (let y = 0; y < 640; y += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.fillRect(0, y, 1024, 1)
    }
  })
}

/** Afficheur de destination : diodes ambrées, redessiné à chaque changement. */
export class DestinationSign {
  readonly texture: THREE.CanvasTexture
  private readonly ctx: CanvasRenderingContext2D
  private readonly canvas: HTMLCanvasElement
  private text = ''

  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = 1024
    this.canvas.height = 96
    this.ctx = this.canvas.getContext('2d')!
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
  }

  set(text: string) {
    if (text === this.text) return
    this.text = text
    const { ctx } = this
    ctx.fillStyle = PALETTE.carriage.signBack
    ctx.fillRect(0, 0, 1024, 96)
    ctx.font = `600 44px ${sans}`
    ctx.textBaseline = 'middle'
    ctx.fillStyle = PALETTE.carriage.sign
    ctx.shadowColor = PALETTE.carriage.sign
    ctx.shadowBlur = 14
    ctx.fillText(text.toUpperCase(), 28, 50)
    ctx.shadowBlur = 0
    // Grille de diodes
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    for (let x = 0; x < 1024; x += 4) ctx.fillRect(x, 0, 1, 96)
    for (let y = 0; y < 96; y += 4) ctx.fillRect(0, y, 1024, 1)
    this.texture.needsUpdate = true
  }
}
