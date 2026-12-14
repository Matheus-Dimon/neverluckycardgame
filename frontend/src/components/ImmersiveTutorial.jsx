import React, { useState, useEffect, useRef, useCallback, useContext } from 'react'
import { GameContext } from '../context/GameContext.jsx'
import Icon from './icons.jsx'

/* ═══════════════════════════════════════════════════════════
   6-chapter deterministic tutorial script
═══════════════════════════════════════════════════════════ */
const CHAPTERS = [
  {
    id: 'ch1', number: 1, title: 'Mana e Cartas', icon: 'mana',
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
        text: 'A brasa no canto superior esquerdo de cada carta é o custo de mana. Cartas com moldura dourada podem ser jogadas agora. As apagadas custam mais do que você tem.',
        highlights: ['.hand'],
      },
      {
        type: 'do',
        title: 'Jogue sua Primeira Carta',
        text: 'Clique em uma carta de moldura dourada na sua mão: ela vai sozinha para a fileira da classe dela.',
        hint: 'Clique numa carta de moldura dourada',
        watchFor: 'PLAY_CARD',
        highlights: [],
      },
    ],
  },
  {
    id: 'ch2', number: 2, title: 'Unidades e Classes', icon: 'swords',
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
        text: 'O número em vermelho-sangue, à esquerda, é o ataque (em pergaminho, é cura). O número em ferro, à direita, é a defesa, ou seja, a vida da unidade. Quando defesa chega a 0 a unidade vai para o cemitério e pode ativar efeitos de Deathrattle.',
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
    id: 'ch3', number: 3, title: 'Combate', icon: 'burst',
    steps: [
      {
        type: 'read',
        title: 'Como Atacar',
        text: 'No seu turno: primeiro clique em uma unidade sua de moldura dourada (disponível para atacar). Depois clique no alvo inimigo — unidade ou herói. O ataque é executado imediatamente.',
        highlights: ['.unit-attackable'],
      },
      {
        type: 'do',
        title: 'Execute um Ataque',
        text: 'Selecione uma das suas unidades (moldura dourada) e clique em um inimigo para atacar.',
        hint: 'Unidade dourada, depois o inimigo',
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
    id: 'ch4', number: 4, title: 'Efeitos Especiais', icon: 'ward',
    steps: [
      {
        type: 'read',
        title: 'Taunt: Provocação',
        text: 'Cartas com Taunt forçam o inimigo a atacá-las primeiro. Enquanto uma unidade com Taunt estiver em campo, o herói inimigo e outras unidades não podem ser alvos.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'Charge e Lifesteal',
        text: 'Charge: a unidade pode atacar no mesmo turno em que é jogada — útil para surpresas. Lifesteal: o dano causado cura o herói aliado pelo mesmo valor. Combinados são devastadores.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'Deathrattle: Último Fôlego',
        text: 'Quando uma unidade com Deathrattle morre, ela ativa um efeito — geralmente causa dano ao inimigo com menor defesa. A morte de uma unidade pode virar o jogo.',
        highlights: [],
      },
      {
        type: 'read',
        title: 'Battlecry: Ao Entrar em Campo',
        text: 'Cartas com Battlecry ativam um efeito instantâneo ao serem jogadas: causar dano, curar aliados, comprar cartas ou fortalecer unidades. O efeito ocorre automaticamente ao posicionar.',
        highlights: [],
      },
    ],
  },
  {
    id: 'ch5', number: 5, title: 'Poderes do Herói', icon: 'flame',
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
        text: 'Clique em um dos poderes do herói na barra lateral (placas douradas) para ativá-lo. Verifique se tem mana suficiente: o custo aparece ao lado da brasa.',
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
    id: 'ch6', number: 6, title: 'Passivas e Estratégia', icon: 'candle',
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
        highlights: ['[data-tutorial="end-turn"]'],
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

  if (phase === 'intro') {
    return (
      <div className="tutorial-overlay">
        <div className="tutorial-card is-cover panel">
          <div className="tutorial-head"><b>Capítulo {chapter.number} / {CHAPTERS.length}</b></div>
          <Icon name={chapter.icon} className="tutorial-sigil" />
          <h2>{chapter.title}</h2>
          <div className="bar"><i style={{ width: `${progress}%` }} /></div>
          <p>{chapter.steps.length} lições · {progress}% concluído</p>
          <button className="btn btn-primary" onClick={() => setPhase('step')}>Iniciar Capítulo</button>
          {chapterIdx === 0 && (
            <div><button className="link-button" onClick={exitTutorial}>Pular tutorial inteiro</button></div>
          )}
        </div>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="tutorial-overlay">
        <div className="tutorial-card is-cover panel">
          <Icon name="chalice" className="tutorial-sigil" />
          <h2>Tutorial Concluído!</h2>
          <p>Você aprendeu tudo: mana, unidades, combate, efeitos especiais, poderes do herói e habilidades passivas.</p>
          <p><strong>NeverLucky</strong>: zero sorte, pura habilidade. Boa sorte não existe aqui.</p>
          <button className="btn btn-primary" onClick={exitTutorial}><Icon name="swords" /> Ir para o Menu</button>
        </div>
      </div>
    )
  }

  // 'read' steps cover the board; 'do' steps are a banner that leaves it clickable, since
  // performing the action is what advances them
  const isDo = step.type === 'do'

  return (
    <>
      <button className="btn btn-small tutorial-exit" data-sfx="back" onClick={exitTutorial} title="Sair do tutorial">
        <Icon name="close" /> Sair
      </button>

      <div className={`tutorial-overlay ${isDo ? 'is-practice' : ''}`}>
        <div className="tutorial-card panel">
          <div className="tutorial-head">
            <b><Icon name={chapter.icon} /> {chapter.title}</b>
            <span>Passo {doneSteps + 1} / {TOTAL_STEPS}</span>
          </div>
          <h2>{step.title}</h2>
          <p>{step.text}</p>
          {isDo && (
            <>
              <div className="tutorial-hint panel-flat"><Icon name="hand" /> {step.hint}</div>
              <span className="tutorial-waiting">Execute a ação acima para continuar…</span>
            </>
          )}
          <div className="bar"><i style={{ width: `${progress}%` }} /></div>
          {!isDo && (
            <button className="btn btn-primary btn-wide" data-sfx="page" onClick={advance}>Próximo <Icon name="next" /></button>
          )}
        </div>
      </div>
    </>
  )
}
