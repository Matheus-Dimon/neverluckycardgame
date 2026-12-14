import React, { useState, useEffect, useRef, useCallback, useContext } from 'react'
import { GameContext } from '../context/GameContext.jsx'

/* ═══════════════════════════════════════════════════════════
   6-chapter deterministic tutorial script
═══════════════════════════════════════════════════════════ */
const CHAPTERS = [
  {
    id: 'ch1', number: 1, title: 'Mana e Cartas', icon: '💎', accent: '#60a5fa',
    steps: [
      {
        type: 'read',
        title: 'Cristais de Mana',
        text: 'Mana é a moeda do jogo. No início de cada turno você ganha cristais — P1 começa com 1, P2 começa com 3. Use mana para jogar cartas e ativar poderes do herói.',
        highlights: ['[data-hero="player1"]'],
      },
      {
        type: 'read',
        title: 'Cartas na Mão',
        text: 'O número azul no canto superior esquerdo de cada carta é o custo de mana. Cartas com borda verde brilhante podem ser jogadas agora. Cartas com borda vermelha custam mais do que você tem.',
        highlights: ['.hand'],
      },
      {
        type: 'do',
        title: 'Jogue sua Primeira Carta',
        text: 'Clique em uma carta com borda verde brilhante na sua mão e depois clique em uma lane (Melee, Ranged ou Support) para posicioná-la em campo.',
        hint: 'Carta verde → clique na lane',
        watchFor: 'PLAY_CARD',
        highlights: [],
      },
    ],
  },
  {
    id: 'ch2', number: 2, title: 'Unidades e Classes', icon: '⚔', accent: '#c8a84b',
    steps: [
      {
        type: 'read',
        title: 'Três Classes de Unidades',
        text: 'Cada carta tem uma classe que define sua lane: Guerreiro (Melee/hexágono), Arqueiro (Ranged/diamante) ou Clérigo (Support/hex-largo). Coloque cada unidade na lane correta.',
        highlights: ['.lanes-vertical'],
      },
      {
        type: 'read',
        title: 'Ataque e Defesa',
        text: '⚔️ indica o poder de ataque. 🛡️ indica os pontos de defesa (vida da unidade). Quando defesa chega a 0 a unidade vai para o cemitério e pode ativar efeitos de Deathrattle.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'Restrições por Lane',
        text: 'Guerreiros protegem a lane melee e só atacam inimigos melee. Arqueiros e Clérigos podem atacar qualquer alvo — unidades ou o herói inimigo diretamente.',
        highlights: ['.lane-melee, .lane-ranged, .lane-support'],
      },
    ],
  },
  {
    id: 'ch3', number: 3, title: 'Combate', icon: '💥', accent: '#f87171',
    steps: [
      {
        type: 'read',
        title: 'Como Atacar',
        text: 'No seu turno: ① Clique em uma unidade sua com borda verde (disponível para atacar). ② Clique no alvo inimigo — unidade ou herói. O ataque é executado imediatamente.',
        highlights: ['.unit-attackable'],
      },
      {
        type: 'do',
        title: 'Execute um Ataque',
        text: 'Selecione uma das suas unidades (borda verde brilhante) e clique em um inimigo para atacar.',
        hint: 'Unidade verde → clique no inimigo',
        watchFor: 'APPLY_ATTACK_DAMAGE',
        highlights: ['.unit-attackable'],
      },
      {
        type: 'read',
        title: 'Contra-Ataque',
        text: 'Quando você ataca, o alvo reage com seu próprio poder de ataque. Ambas as unidades se ferem simultaneamente. Avalie se o tradeoff de dano vale antes de cada ataque.',
        highlights: [],
      },
    ],
  },
  {
    id: 'ch4', number: 4, title: 'Efeitos Especiais', icon: '✦', accent: '#a78bfa',
    steps: [
      {
        type: 'read',
        title: 'Taunt — Provocação 🛡️',
        text: 'Cartas com Taunt forçam o inimigo a atacá-las primeiro. Enquanto uma unidade com Taunt estiver em campo, o herói inimigo e outras unidades não podem ser alvos.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'Charge ⚡ e Lifesteal 💉',
        text: 'Charge: a unidade pode atacar no mesmo turno em que é jogada — útil para surpresas. Lifesteal: o dano causado cura o herói aliado pelo mesmo valor. Combinados são devastadores.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'Deathrattle ☠ — Último Fôlego',
        text: 'Quando uma unidade com Deathrattle morre, ela ativa um efeito — geralmente causa dano ao inimigo com menor defesa. A morte de uma unidade pode virar o jogo.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'Battlecry — Ao Entrar em Campo',
        text: 'Cartas com Battlecry ativam um efeito instantâneo ao serem jogadas: causar dano, curar aliados, comprar cartas ou fortalecer unidades. O efeito ocorre automaticamente ao posicionar.',
        highlights: [],
      },
    ],
  },
  {
    id: 'ch5', number: 5, title: 'Poderes do Herói', icon: '◈', accent: '#c084fc',
    steps: [
      {
        type: 'read',
        title: 'Poderes do Herói',
        text: 'Na barra lateral você tem poderes especiais do herói. Cada poder custa mana e pode ser usado uma vez por turno. Escolha 2 de 8 poderes disponíveis antes de jogar.',
        highlights: ['.hero-powers-container'],
      },
      {
        type: 'do',
        title: 'Ative um Poder',
        text: 'Clique em um dos poderes do herói na barra lateral (painéis dourados) para ativá-lo. Verifique se tem mana suficiente — o custo aparece em azul.',
        hint: 'Clique num poder do herói na barra lateral',
        watchFor: 'USE_HERO_POWER',
        highlights: ['.hero-power'],
      },
      {
        type: 'read',
        title: 'Tipos de Poderes',
        text: 'Os poderes incluem: dano direto ao inimigo, cura do herói, compra de carta do deck, boost de mana, ressurreição do cemitério. Combine com seu deck para criar sinergias poderosas.',
        highlights: [],
      },
    ],
  },
  {
    id: 'ch6', number: 6, title: 'Passivas e Estratégia', icon: '◉', accent: '#34d399',
    steps: [
      {
        type: 'read',
        title: 'Habilidades Passivas',
        text: 'Antes de cada jogo você escolhe 3 passivas de 10 opções. Elas concedem bônus permanentes: +3 de ataque para Guerreiros, +4 de defesa para Arqueiros, +4 ranged para Clérigos, e mais.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'NeverLucky = Zero Sorte',
        text: 'Este jogo elimina completamente a aleatoriedade das regras. Os dados só aparecem antes da partida, quando os dois jogadores querem começar do mesmo jeito. O vencedor é sempre o jogador mais estratégico — a habilidade é o único fator.',
        highlights: [],
      },
      {
        type: 'do',
        title: 'Encerre o Turno',
        text: 'Para concluir o tutorial, clique em "Encerrar Turno". Você dominou os fundamentos — agora é hora de duelar de verdade, sem depender da sorte.',
        hint: 'Clique em "Encerrar Turno"',
        watchFor: 'END_TURN',
        highlights: ['.controls .btn'],
      },
    ],
  },
]

const TOTAL_STEPS = CHAPTERS.reduce((n, c) => n + c.steps.length, 0)

/* ── helpers ── */
function fieldSize(player) {
  if (!player?.field) return 0
  return (player.field.melee?.length || 0) + (player.field.ranged?.length || 0) + (player.field.support?.length || 0)
}
function graveyardTotal(state) {
  return (state.player1?.graveyard?.length || 0) + (state.player2?.graveyard?.length || 0)
}

/* ═══════════════════════════════════════════════════════════
   Component
═══════════════════════════════════════════════════════════ */
export default function ImmersiveTutorial({ isOpen, onClose, onFinishTutorial }) {
  const { state, dispatch } = useContext(GameContext)

  const [phase, setPhase]           = useState('intro') // 'intro' | 'step' | 'done'
  const [chapterIdx, setChapterIdx] = useState(0)
  const [stepIdx, setStepIdx]       = useState(0)

  const prevStateRef = useRef(null)
  const posRef       = useRef({ chapterIdx: 0, stepIdx: 0, phase: 'intro' })

  // Keep posRef in sync
  useEffect(() => {
    posRef.current = { chapterIdx, stepIdx, phase }
  }, [chapterIdx, stepIdx, phase])

  const chapter = CHAPTERS[chapterIdx]
  const step    = chapter?.steps[stepIdx]

  const doneSteps = CHAPTERS.slice(0, chapterIdx).reduce((n, c) => n + c.steps.length, 0) + stepIdx
  const progress  = Math.round((doneSteps / TOTAL_STEPS) * 100)

  /* ── exit the whole tutorial back to the menu ── */
  const exitTutorial = useCallback(() => {
    if (onFinishTutorial) onFinishTutorial()
    else if (onClose) onClose()
  }, [onFinishTutorial, onClose])

  /* ── advance to the next step/chapter ── */
  const advance = useCallback(() => {
    const { chapterIdx: ci, stepIdx: si } = posRef.current
    const ch = CHAPTERS[ci]
    if (si + 1 < ch.steps.length) {
      setStepIdx(si + 1)
      setPhase('step')
    } else if (ci + 1 < CHAPTERS.length) {
      setChapterIdx(ci + 1)
      setStepIdx(0)
      setPhase('intro')
    } else {
      setPhase('done')
    }
  }, []) // posRef handles staleness

  /* ── capture the baseline state when a 'do' step begins ──
     Runs only on step entry (not on every state change) so the first action
     the player performs is compared against the pre-action snapshot. */
  useEffect(() => {
    if (isOpen && phase === 'step' && step?.type === 'do') {
      prevStateRef.current = state
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase, chapterIdx, stepIdx])

  /* ── detect action completion on 'do' steps ──
     The player MUST perform the action for the step to advance (no skipping). */
  useEffect(() => {
    if (!isOpen || posRef.current.phase !== 'step') return
    const currentStep = CHAPTERS[posRef.current.chapterIdx]?.steps[posRef.current.stepIdx]
    if (!currentStep || currentStep.type !== 'do') return
    if (!prevStateRef.current) { prevStateRef.current = state; return }

    const prev = prevStateRef.current
    const curr = state
    let done = false

    // Sum of all enemy unit defense — drops whenever any enemy takes damage.
    const enemyDef = p => [...(p.player2?.field?.melee || []), ...(p.player2?.field?.ranged || [])]
      .reduce((s, c) => s + (c.defense || 0), 0)

    switch (currentStep.watchFor) {
      case 'PLAY_CARD':
        done = fieldSize(curr.player1) > fieldSize(prev.player1)
        break
      case 'APPLY_ATTACK_DAMAGE':
        // Fire whether the player hit the hero, killed a unit, or just damaged one.
        done = curr.player2?.hp < prev.player2?.hp
          || graveyardTotal(curr) > graveyardTotal(prev)
          || enemyDef(curr) < enemyDef(prev)
        break
      case 'USE_HERO_POWER': {
        const manaDown   = curr.player1?.mana < prev.player1?.mana
        const noNewCard  = fieldSize(curr.player1) === fieldSize(prev.player1)
        done = manaDown && noNewCard
        break
      }
      case 'END_TURN':
        done = (curr.turnCount || 0) > (prev.turnCount || 0)
        break
    }

    prevStateRef.current = curr
    if (done) advance()
  }, [state, isOpen, advance])

  /* ── highlight DOM elements for current step ── */
  useEffect(() => {
    if (!isOpen || phase !== 'step') return
    document.querySelectorAll('.tutorial-highlight').forEach(el => el.classList.remove('tutorial-highlight'))
    step?.highlights?.forEach(sel => {
      try { document.querySelectorAll(sel).forEach(el => el.classList.add('tutorial-highlight')) } catch {}
    })
    return () => {
      document.querySelectorAll('.tutorial-highlight').forEach(el => el.classList.remove('tutorial-highlight'))
    }
  }, [isOpen, phase, chapterIdx, stepIdx, step])

  /* ── reset when tutorial opens ── */
  useEffect(() => {
    if (!isOpen) {
      document.querySelectorAll('.tutorial-highlight').forEach(el => el.classList.remove('tutorial-highlight'))
      return
    }
    setPhase('intro')
    setChapterIdx(0)
    setStepIdx(0)
    prevStateRef.current = null
  }, [isOpen])

  if (!isOpen) return null

  /* ═══════════════════════════════════
     CHAPTER INTRO
  ═══════════════════════════════════ */
  if (phase === 'intro') {
    return (
      <div style={S.overlay}>
        <div style={{ ...S.card, borderColor: chapter.accent }}>
          <div style={{ ...S.badge, background: chapter.accent }}>
            Capítulo {chapter.number} / {CHAPTERS.length}
          </div>
          <div style={{ fontSize: 68, margin: '16px 0 8px', lineHeight: 1 }}>{chapter.icon}</div>
          <h2 style={{ ...S.title, color: chapter.accent }}>{chapter.title}</h2>
          <p style={S.muted}>{chapter.steps.length} lições</p>

          <div style={S.bar}><div style={{ ...S.barFill, width: `${progress}%`, background: chapter.accent }} /></div>
          <p style={{ ...S.muted, marginBottom: 28 }}>{progress}% concluído</p>

          <button
            style={{ ...S.btn, background: chapter.accent, color: '#000' }}
            onClick={() => setPhase('step')}
          >
            Iniciar Capítulo →
          </button>

          {chapterIdx === 0 && (
            <button style={{ ...S.ghost, marginTop: 12 }} onClick={exitTutorial}>
              Pular tutorial inteiro
            </button>
          )}
        </div>
      </div>
    )
  }

  /* ═══════════════════════════════════
     DONE SCREEN
  ═══════════════════════════════════ */
  if (phase === 'done') {
    return (
      <div style={S.overlay}>
        <div style={{ ...S.card, borderColor: '#34d399', maxWidth: 440 }}>
          <div style={{ fontSize: 72, lineHeight: 1, marginBottom: 16 }}>🏆</div>
          <h2 style={{ ...S.title, color: '#34d399' }}>Tutorial Concluído!</h2>
          <p style={S.body}>
            Você aprendeu tudo: mana, unidades, combate, efeitos especiais, poderes do herói e habilidades passivas.
            <br /><br />
            <strong style={{ color: '#34d399' }}>NeverLucky</strong> — zero sorte, pura habilidade. Boa sorte não existe aqui.
          </p>
          <button
            style={{ ...S.btn, background: '#34d399', color: '#000' }}
            onClick={exitTutorial}
          >
            Ir para o Menu ⚔
          </button>
        </div>
      </div>
    )
  }

  /* ═══════════════════════════════════
     STEP — centered instructions
     · 'read' steps: a centered modal (dimmed backdrop) — read then "Próximo".
     · 'do'   steps: a top-centre banner that leaves the board clickable so the
       player can actually perform the action (which is what advances the step).
  ═══════════════════════════════════ */
  const isDo = step.type === 'do'

  return (
    <>
      {/* Exit tutorial (back to menu) */}
      <button style={S.exitBtn} onClick={exitTutorial} title="Sair do tutorial">✕ Sair</button>

      {isDo ? (
        <div style={S.doWrap}>
          <div style={{ ...S.doCard, borderColor: chapter.accent }}>
            <div style={S.stepHead}>
              <span style={{ ...S.badge, background: chapter.accent, fontSize: 11 }}>
                {chapter.icon} {chapter.title}
              </span>
              <span style={S.muted}>Passo {doneSteps + 1} / {TOTAL_STEPS}</span>
            </div>
            <h3 style={{ ...S.stepTitle, color: chapter.accent }}>{step.title}</h3>
            <p style={S.stepText}>{step.text}</p>
            <div style={{ ...S.hint, borderColor: `${chapter.accent}66` }}>
              <span style={{ color: chapter.accent, marginRight: 8 }}>▶</span>{step.hint}
            </div>
            <div style={S.waiting}>
              <span style={{ ...S.dot, background: chapter.accent }} />
              Execute a ação acima para continuar…
            </div>
            <div style={{ ...S.bar, marginTop: 12 }}>
              <div style={{ ...S.barFill, width: `${progress}%`, background: chapter.accent }} />
            </div>
          </div>
        </div>
      ) : (
        <div style={S.readOverlay}>
          <div style={{ ...S.card, borderColor: chapter.accent, maxWidth: 540 }}>
            <div style={S.stepHead}>
              <span style={{ ...S.badge, background: chapter.accent }}>
                {chapter.icon} {chapter.title}
              </span>
              <span style={S.muted}>Passo {doneSteps + 1} / {TOTAL_STEPS}</span>
            </div>
            <h2 style={{ ...S.title, color: chapter.accent, fontSize: 24, margin: '14px 0 12px' }}>
              {step.title}
            </h2>
            <p style={{ ...S.body, fontSize: 16, textAlign: 'left', margin: '0 0 22px' }}>{step.text}</p>
            <div style={S.bar}>
              <div style={{ ...S.barFill, width: `${progress}%`, background: chapter.accent }} />
            </div>
            <button
              style={{ ...S.btn, background: chapter.accent, color: '#000', marginTop: 20, width: '100%' }}
              onClick={advance}
            >
              Próximo →
            </button>
          </div>
        </div>
      )}

      {/* Tutorial highlight + waiting-dot CSS */}
      <style>{`
        .tutorial-highlight {
          box-shadow: 0 0 0 3px ${chapter.accent}, 0 0 20px ${chapter.accent}88 !important;
          border-radius: 8px !important;
          transition: box-shadow 0.3s ease !important;
          position: relative !important;
          z-index: 9999 !important;
        }
        @keyframes nlTutPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.35; transform: scale(0.7); }
        }
      `}</style>
    </>
  )
}

/* ── inline styles ── */
const S = {
  overlay: {
    position:       'fixed',
    inset:          0,
    background:     'rgba(0,0,0,0.70)',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    zIndex:         10000,
    backdropFilter: 'blur(5px)',
  },
  card: {
    background:   'linear-gradient(135deg, #1e293b, #0f172a)',
    borderRadius: 20,
    padding:      '36px 44px',
    textAlign:    'center',
    border:       '2px solid',
    boxShadow:    '0 24px 80px rgba(0,0,0,0.9)',
    maxWidth:     480,
    width:        '90%',
  },
  /* Read step: centered dimmed modal */
  readOverlay: {
    position:       'fixed',
    inset:          0,
    background:     'rgba(0,0,0,0.68)',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    zIndex:         10000,
    backdropFilter: 'blur(4px)',
    padding:        20,
  },
  /* Do step: top-centre banner, board stays interactive */
  doWrap: {
    position:       'fixed',
    top:            18,
    left:           0,
    right:          0,
    display:        'flex',
    justifyContent: 'center',
    zIndex:         10000,
    pointerEvents:  'none',
    padding:        '0 16px',
  },
  doCard: {
    width:         440,
    maxWidth:      '92vw',
    background:    'linear-gradient(135deg, #1e293b, #0f172a)',
    borderRadius:  16,
    padding:       '18px 22px',
    border:        '2px solid',
    boxShadow:     '0 16px 60px rgba(0,0,0,0.9)',
    pointerEvents: 'auto',
  },
  stepHead: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   10,
  },
  waiting: {
    display:      'flex',
    alignItems:   'center',
    gap:          8,
    fontSize:     13,
    fontStyle:    'italic',
    color:        '#94a3b8',
    marginTop:    4,
  },
  dot: {
    width:        9,
    height:       9,
    borderRadius: '50%',
    display:      'inline-block',
    animation:    'nlTutPulse 1.1s ease-in-out infinite',
  },
  badge: {
    display:       'inline-block',
    padding:       '4px 12px',
    borderRadius:  20,
    fontSize:      12,
    fontWeight:    800,
    color:         '#000',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize:  28,
    fontWeight: 900,
    margin:    '0 0 6px',
  },
  stepTitle: {
    fontSize:  16,
    fontWeight: 800,
    margin:    '0 0 8px',
  },
  body: {
    color:      '#e2e8f0',
    fontSize:   15,
    lineHeight: 1.7,
    margin:     '0 0 28px',
  },
  stepText: {
    color:      '#e2e8f0',
    fontSize:   15,
    lineHeight: 1.6,
    margin:     '0 0 12px',
  },
  hint: {
    background:   'rgba(255,255,255,0.05)',
    borderRadius: 8,
    padding:      '10px 14px',
    fontSize:     14,
    fontWeight:   700,
    color:        '#e2e8f0',
    marginBottom: 12,
    border:       '1px solid rgba(255,255,255,0.08)',
  },
  btn: {
    border:        'none',
    borderRadius:  10,
    padding:       '12px 28px',
    fontSize:      15,
    fontWeight:    800,
    cursor:        'pointer',
    letterSpacing: 0.5,
    transition:    'transform 0.15s',
  },
  ghost: {
    background:   'transparent',
    border:       '1px solid rgba(255,255,255,0.18)',
    borderRadius: 8,
    padding:      '10px 20px',
    color:        'rgba(255,255,255,0.35)',
    fontSize:     14,
    fontWeight:   600,
    cursor:       'pointer',
  },
  muted: {
    color:    'rgba(255,255,255,0.3)',
    fontSize: 13,
    margin:   '0 0 8px',
  },
  bar: {
    height:       4,
    background:   'rgba(255,255,255,0.08)',
    borderRadius: 2,
    overflow:     'hidden',
  },
  barFill: {
    height:     '100%',
    background: '#60a5fa',
    borderRadius: 2,
    transition: 'width 0.5s ease',
  },
  exitBtn: {
    position:   'fixed',
    top:        16,
    left:       16,
    background: 'rgba(0,0,0,0.6)',
    border:     '1px solid rgba(255,255,255,0.15)',
    borderRadius: 8,
    color:      'rgba(255,255,255,0.55)',
    padding:    '8px 14px',
    fontSize:   13,
    fontWeight: 700,
    cursor:     'pointer',
    zIndex:     10001,
  },
}
