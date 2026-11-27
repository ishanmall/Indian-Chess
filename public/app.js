/* ============================================================================
1. ANCIENT INDIAN CHESS CORE (Chaturanga 2P + Chaturaji 4P Dice & Free)
   ============================================================================ */
function createAncientCore() {
  const EMPTY = 0;
  const SAINIK = 1, ASHVA = 2, GAJA = 3, RATHA = 4, MANTRI = 5, RAJA = 6, NAUKA = 7;

  const RED = 0, GREEN = 1, YELLOW = 2, BLACK = 3;
  const WHITE_2P = 1, BLACK_2P = 2;

  const COLOR_NAMES_4P = ['Red', 'Green', 'Yellow', 'Black'];
  const TEAM_4P = [1, 0, 1, 0]; // Team A: Green+Black | Team B: Red+Yellow
  const ALLY_4P = [YELLOW, BLACK, RED, GREEN];
  const FWD_4P = [[0, -1], [-1, 0], [0, 1], [1, 0]];
  const THRONE_SQ = [39, 59, 24, 4];

  function pack(color, type) { return type === 0 ? 0 : ((color << 3) | type); }
  function pType(v) { return v & 7; }
  function pColor(v) { return v >> 3; }
  function encodeMove(from, to, promo = 0) { return from | (to << 6) | (promo << 12); }

  const KNIGHT_DR = [-2, -2, -1, -1, 1, 1, 2, 2];
  const KNIGHT_DC = [-1, 1, -2, 2, -2, 2, -1, 1];
  const KING_DR   = [-1, -1, -1, 0, 0, 1, 1, 1];
  const KING_DC   = [-1, 0, 1, -1, 1, -1, 0, 1];
  const DIAG_DR   = [-1, -1, 1, 1];
  const DIAG_DC   = [-1, 1, -1, 1];
  const ORTHO_DR  = [-1, 1, 0, 0];
  const ORTHO_DC  = [0, 0, -1, 1];

  function createInitialState(ruleMode) {
    const board = new Uint8Array(64);
    if (ruleMode === 'chaturanga') {
      const back = [GAJA, RATHA, ASHVA, MANTRI, RAJA, ASHVA, RATHA, GAJA];
      for (let c = 0; c < 8; c++) {
        board[c] = pack(BLACK_2P, back[c]);
        board[8 + c] = pack(BLACK_2P, SAINIK);
        board[48 + c] = pack(WHITE_2P, SAINIK);
        board[56 + c] = pack(WHITE_2P, back[c]);
      }
      return { ruleMode, board, turn: WHITE_2P, kingSq: [0, 60, 4], halfmove: 0, fullmove: 1 };
    }

    // Green (South)
    board[56] = pack(GREEN, NAUKA); board[57] = pack(GREEN, ASHVA);
    board[58] = pack(GREEN, GAJA);  board[59] = pack(GREEN, RAJA);
    for (let c = 0; c < 4; c++) board[48 + c] = pack(GREEN, SAINIK);

    // Red (East)
    board[63] = pack(RED, NAUKA); board[55] = pack(RED, ASHVA);
    board[47] = pack(RED, GAJA);  board[39] = pack(RED, RAJA);
    for (let r = 4; r <= 7; r++) board[(r << 3) | 6] = pack(RED, SAINIK);

    // Black (North)
    board[7] = pack(BLACK, NAUKA); board[6] = pack(BLACK, ASHVA);
    board[5] = pack(BLACK, GAJA);  board[4] = pack(BLACK, RAJA);
    for (let c = 4; c < 8; c++) board[8 + c] = pack(BLACK, SAINIK);

    // Yellow (West)
    board[0] = pack(YELLOW, NAUKA); board[8] = pack(YELLOW, ASHVA);
    board[16] = pack(YELLOW, GAJA); board[24] = pack(YELLOW, RAJA);
    for (let r = 0; r <= 3; r++) board[(r << 3) | 1] = pack(YELLOW, SAINIK);

    return {
      ruleMode, board, turn: RED,
      kingAlive: [true, true, true, true],
      controller: [RED, GREEN, YELLOW, BLACK],
      singhasana: [false, false, false, false],
      dice: null, halfmove: 0, fullmove: 1
    };
  }

  function cloneState(s) {
    return {
      ruleMode: s.ruleMode,
      board: new Uint8Array(s.board),
      turn: s.turn,
      kingSq: s.kingSq ? [...s.kingSq] : undefined,
      kingAlive: s.kingAlive ? [...s.kingAlive] : undefined,
      controller: s.controller ? [...s.controller] : undefined,
      singhasana: s.singhasana ? [...s.singhasana] : undefined,
      dice: s.dice, halfmove: s.halfmove, fullmove: s.fullmove
    };
  }

  function isSquareAttacked2P(state, sq, byColor) {
    const b = state.board, r = sq >> 3, c = sq & 7;
    const pr = byColor === WHITE_2P ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) {
      const sp = pack(byColor, SAINIK);
      if (c > 0 && b[(pr << 3) | (c - 1)] === sp) return true;
      if (c < 7 && b[(pr << 3) | (c + 1)] === sp) return true;
    }
    const kn = pack(byColor, ASHVA);
    for (let i = 0; i < 8; i++) {
      const nr = r + KNIGHT_DR[i], nc = c + KNIGHT_DC[i];
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[(nr << 3) | nc] === kn) return true;
    }
    const kg = pack(byColor, RAJA);
    for (let i = 0; i < 8; i++) {
      const nr = r + KING_DR[i], nc = c + KING_DC[i];
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[(nr << 3) | nc] === kg) return true;
    }
    const mn = pack(byColor, MANTRI);
    for (let d = 0; d < 4; d++) {
      const nr = r + DIAG_DR[d], nc = c + DIAG_DC[d];
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[(nr << 3) | nc] === mn) return true;
    }
    const gj = pack(byColor, GAJA);
    for (let d = 0; d < 4; d++) {
      const nr = r + ORTHO_DR[d] * 2, nc = c + ORTHO_DC[d] * 2;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[(nr << 3) | nc] === gj) return true;
    }
    const rt = pack(byColor, RATHA);
    for (let d = 0; d < 4; d++) {
      let nr = r + ORTHO_DR[d], nc = c + ORTHO_DC[d];
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const v = b[(nr << 3) | nc];
        if (v !== 0) { if (v === rt) return true; break; }
        nr += ORTHO_DR[d]; nc += ORTHO_DC[d];
      }
    }
    return false;
  }

  function inCheck2P(state, color) {
    return isSquareAttacked2P(state, state.kingSq[color], color === WHITE_2P ? BLACK_2P : WHITE_2P);
  }

  function canCapture4P(state, attackerColor, attackerType, targetVal) {
    if (targetVal === 0) return true;
    const targetColor = pColor(targetVal), targetType = pType(targetVal);
    if (targetColor === attackerColor) return false;
    if (TEAM_4P[targetColor] === TEAM_4P[attackerColor] && state.kingAlive[targetColor]) return false;
    if (state.ruleMode === 'chaturaji_dice') {
      if ((attackerType === NAUKA || attackerType === SAINIK) &&
          (targetType === RAJA || targetType === GAJA || targetType === ASHVA)) return false;
    }
    return true;
  }

  function diceAllowsType(diceVal, type) {
    if (diceVal === null || diceVal === undefined) return true;
    if (diceVal === 2) return type === NAUKA;
    if (diceVal === 3) return type === ASHVA;
    if (diceVal === 4) return type === GAJA;
    if (diceVal === 5) return type === RAJA || type === SAINIK;
    return false;
  }

  function generateLegalMoves(state, forcedDice = null) {
    const b = state.board, moves = [];

    if (state.ruleMode === 'chaturanga') {
      const turn = state.turn, pseudo = [];
      for (let sq = 0; sq < 64; sq++) {
        const v = b[sq];
        if (v === 0 || pColor(v) !== turn) continue;
        const type = pType(v), r = sq >> 3, c = sq & 7;

        if (type === SAINIK) {
          const dir = turn === WHITE_2P ? -1 : 1, promoRow = turn === WHITE_2P ? 0 : 7, nr = r + dir;
          if (nr >= 0 && nr < 8) {
            const fwd = (nr << 3) | c;
            if (b[fwd] === 0) pseudo.push(encodeMove(sq, fwd, nr === promoRow ? MANTRI : 0));
            for (let dc = -1; dc <= 1; dc += 2) {
              const nc = c + dc;
              if (nc >= 0 && nc < 8) {
                const to = (nr << 3) | nc;
                if (b[to] !== 0 && pColor(b[to]) !== turn) pseudo.push(encodeMove(sq, to, nr === promoRow ? MANTRI : 0));
              }
            }
          }
        } else if (type === RAJA) {
          for (let i = 0; i < 8; i++) {
            const nr = r + KING_DR[i], nc = c + KING_DC[i];
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const to = (nr << 3) | nc;
              if (b[to] === 0 || pColor(b[to]) !== turn) pseudo.push(encodeMove(sq, to));
            }
          }
        } else if (type === MANTRI) {
          for (let d = 0; d < 4; d++) {
            const nr = r + DIAG_DR[d], nc = c + DIAG_DC[d];
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const to = (nr << 3) | nc;
              if (b[to] === 0 || pColor(b[to]) !== turn) pseudo.push(encodeMove(sq, to));
            }
          }
        } else if (type === GAJA) {
          for (let d = 0; d < 4; d++) {
            const nr = r + ORTHO_DR[d] * 2, nc = c + ORTHO_DC[d] * 2;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const to = (nr << 3) | nc;
              if (b[to] === 0 || pColor(b[to]) !== turn) pseudo.push(encodeMove(sq, to));
            }
          }
        } else if (type === ASHVA) {
          for (let i = 0; i < 8; i++) {
            const nr = r + KNIGHT_DR[i], nc = c + KNIGHT_DC[i];
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const to = (nr << 3) | nc;
              if (b[to] === 0 || pColor(b[to]) !== turn) pseudo.push(encodeMove(sq, to));
            }
          }
        } else if (type === RATHA) {
          for (let d = 0; d < 4; d++) {
            let nr = r + ORTHO_DR[d], nc = c + ORTHO_DC[d];
            while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const to = (nr << 3) | nc;
              if (b[to] === 0) pseudo.push(encodeMove(sq, to));
              else { if (pColor(b[to]) !== turn) pseudo.push(encodeMove(sq, to)); break; }
              nr += ORTHO_DR[d]; nc += ORTHO_DC[d];
            }
          }
        }
      }
      for (const m of pseudo) {
        const next = cloneState(state);
        applyMove(next, m);
        if (!inCheck2P(next, turn)) moves.push(m);
      }
      return moves;
    }

    const activeTurn = state.turn;
    const diceFilter = state.ruleMode === 'chaturaji_dice' ? (forcedDice !== null ? forcedDice : state.dice) : null;
    const sainikCounts = [0, 0, 0, 0], nonKingCounts = [0, 0, 0, 0], shipCounts = [0, 0, 0, 0];

    for (let sq = 0; sq < 64; sq++) {
      const v = b[sq];
      if (!v) continue;
      const col = pColor(v), t = pType(v);
      if (t === SAINIK) sainikCounts[col]++;
      if (t === NAUKA) shipCounts[col]++;
      if (t !== RAJA) nonKingCounts[col]++;
    }

    for (let sq = 0; sq < 64; sq++) {
      const v = b[sq];
      if (v === 0) continue;
      const pieceCol = pColor(v);
      if (state.controller[pieceCol] !== activeTurn) continue;
      const type = pType(v);
      if (diceFilter !== null && !diceAllowsType(diceFilter, type)) continue;
      const r = sq >> 3, c = sq & 7;

      if (type === RAJA) {
        for (let i = 0; i < 8; i++) {
          const nr = r + KING_DR[i], nc = c + KING_DC[i];
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = (nr << 3) | nc;
            if (canCapture4P(state, pieceCol, RAJA, b[to])) moves.push(encodeMove(sq, to));
          }
        }
      } else if (type === GAJA) {
        for (let d = 0; d < 4; d++) {
          let nr = r + ORTHO_DR[d], nc = c + ORTHO_DC[d];
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = (nr << 3) | nc;
            if (b[to] === 0) moves.push(encodeMove(sq, to));
            else { if (canCapture4P(state, pieceCol, GAJA, b[to])) moves.push(encodeMove(sq, to)); break; }
            nr += ORTHO_DR[d]; nc += ORTHO_DC[d];
          }
        }
      } else if (type === ASHVA) {
        for (let i = 0; i < 8; i++) {
          const nr = r + KNIGHT_DR[i], nc = c + KNIGHT_DC[i];
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = (nr << 3) | nc;
            if (canCapture4P(state, pieceCol, ASHVA, b[to])) moves.push(encodeMove(sq, to));
          }
        }
      } else if (type === NAUKA) {
        for (let d = 0; d < 4; d++) {
          const nr = r + DIAG_DR[d] * 2, nc = c + DIAG_DC[d] * 2;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = (nr << 3) | nc;
            if (canCapture4P(state, pieceCol, NAUKA, b[to])) moves.push(encodeMove(sq, to));
          }
        }
      } else if (type === SAINIK) {
        const [fdr, fdc] = FWD_4P[pieceCol];
        const nr = r + fdr, nc = c + fdc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const isPromoEdge = (pieceCol === RED && nc === 0) || (pieceCol === GREEN && nr === 0) ||
                              (pieceCol === YELLOW && nc === 7) || (pieceCol === BLACK && nr === 7);
          const isGadlavati = (sainikCounts[pieceCol] === 1 && shipCounts[pieceCol] === 1 && nonKingCounts[pieceCol] === 2);
          const canShatpada = isGadlavati || sainikCounts[pieceCol] <= 2;

          const getPromoType = (tr, tc) => {
            if (!isPromoEdge || !canShatpada) return 0;
            const idx = (pieceCol === GREEN || pieceCol === BLACK) ? tc : tr;
            if (isGadlavati) return GAJA;
            if (idx === 1 || idx === 6) return ASHVA;
            if (idx === 2 || idx === 5) return GAJA;
            return 0;
          };

          const fwdSq = (nr << 3) | nc;
          if (b[fwdSq] === 0) moves.push(encodeMove(sq, fwdSq, getPromoType(nr, nc)));

          const capOffsets = fdr !== 0 ? [[fdr, -1], [fdr, 1]] : [[-1, fdc], [1, fdc]];
          for (const [cdr, cdc] of capOffsets) {
            const cr = r + cdr, cc = c + cdc;
            if (cr >= 0 && cr < 8 && cc >= 0 && cc < 8) {
              const cSq = (cr << 3) | cc;
              if (b[cSq] !== 0 && canCapture4P(state, pieceCol, SAINIK, b[cSq])) {
                moves.push(encodeMove(sq, cSq, getPromoType(cr, cc)));
              }
            }
          }
        }
      }
    }
    return moves;
  }

  function applyMove(state, move) {
    const b = state.board, from = move & 63, to = (move >> 6) & 63, promo = (move >> 12) & 7;
    const movingVal = b[from], moverColor = pColor(movingVal), moverType = pType(movingVal);
    const targetVal = b[to], events = [];

    b[from] = 0;
    const finalType = promo ? promo : moverType;
    b[to] = pack(moverColor, finalType);

    if (state.ruleMode === 'chaturanga') {
      if (moverType === RAJA) state.kingSq[moverColor] = to;
      state.halfmove = (moverType === SAINIK || targetVal !== 0) ? 0 : state.halfmove + 1;
      if (state.turn === BLACK_2P) state.fullmove++;
      state.turn = state.turn === WHITE_2P ? BLACK_2P : WHITE_2P;
      return { captured: targetVal, events, vrihannaukaSqs: [] };
    }

    const vrihannaukaSqs = [];
    if (targetVal !== 0 && pType(targetVal) === RAJA) {
      const deadCol = pColor(targetVal);
      state.kingAlive[deadCol] = false;
      events.push(`${COLOR_NAMES_4P[moverColor]} captured ${COLOR_NAMES_4P[deadCol]}'s Raja!`);
    }

    if (moverType === RAJA) {
      const ally = ALLY_4P[moverColor];
      if (to === THRONE_SQ[ally] && !state.singhasana[moverColor]) {
        state.singhasana[moverColor] = true;
        state.controller[ally] = moverColor;
        events.push(`Singhāsana! ${COLOR_NAMES_4P[moverColor]} commands ${COLOR_NAMES_4P[ally]}'s army!`);
      }
    }

    if (finalType === NAUKA) {
      const r = to >> 3, c = to & 7;
      const blocks = [
        [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]],
        [[r, c], [r, c - 1], [r + 1, c], [r + 1, c - 1]],
        [[r, c], [r, c + 1], [r - 1, c], [r - 1, c + 1]],
        [[r, c], [r, c - 1], [r - 1, c], [r - 1, c - 1]]
      ];
      for (const blk of blocks) {
        if (blk.every(([br, bc]) => br >= 0 && br < 8 && bc >= 0 && bc < 8 && pType(b[(br << 3) | bc]) === NAUKA)) {
          for (const [br, bc] of blk) {
            const bSq = (br << 3) | bc;
            if (bSq === to) continue;
            const sCol = pColor(b[bSq]);
            if (TEAM_4P[sCol] !== TEAM_4P[moverColor]) { b[bSq] = 0; vrihannaukaSqs.push(bSq); }
            else b[bSq] = pack(moverColor, NAUKA);
          }
          events.push(`Vrihannaukā! ${COLOR_NAMES_4P[moverColor]}'s Great Ship captures the 2×2 formation!`);
          break;
        }
      }
    }

    if (promo) events.push(`Shatpada! Promoted to ${promo === GAJA ? 'Elephant' : 'Horse'}.`);
    advanceTurn4P(state);
    return { captured: targetVal, events, vrihannaukaSqs };
  }

  function advanceTurn4P(state) {
    state.dice = null;
    for (let step = 1; step <= 4; step++) {
      const next = (state.turn + step) & 3;
      if (next === RED) state.fullmove++;
      if (state.kingAlive[next] && state.controller[next] === next) { state.turn = next; return; }
    }
  }

  function checkWinner4P(state) {
    const team0Alive = state.kingAlive[GREEN] || state.kingAlive[BLACK];
    const team1Alive = state.kingAlive[RED] || state.kingAlive[YELLOW];
    if (!team0Alive) {
      const chaturaji = (state.singhasana[RED] && state.kingAlive[RED]) || (state.singhasana[YELLOW] && state.kingAlive[YELLOW]);
      return {
        title: chaturaji ? 'Chaturāji Victory!' : 'Red & Yellow Win!',
        sub: chaturaji ? 'Supreme Four-King Chaturāji Victory achieved.' : 'Both opposing Rajas have been captured.'
      };
    }
    if (!team1Alive) {
      const chaturaji = (state.singhasana[GREEN] && state.kingAlive[GREEN]) || (state.singhasana[BLACK] && state.kingAlive[BLACK]);
      return {
        title: chaturaji ? 'Chaturāji Victory!' : 'Green & Black Win!',
        sub: chaturaji ? 'Supreme Four-King Chaturāji Victory achieved.' : 'Both opposing Rajas have been captured.'
      };
    }
    return null;
  }

  return {
    EMPTY, SAINIK, ASHVA, GAJA, RATHA, MANTRI, RAJA, NAUKA,
    RED, GREEN, YELLOW, BLACK, WHITE_2P, BLACK_2P,
    COLOR_NAMES_4P, TEAM_4P, ALLY_4P, THRONE_SQ,
    pack, pType, pColor, encodeMove,
    createInitialState, cloneState,
    inCheck2P, generateLegalMoves, applyMove, advanceTurn4P, checkWinner4P
  };
}

/* ============================================================================
2. MATH & PHYSICS AI WEB WORKER
   ============================================================================ */
function ancientWorkerMain() {
  const C = createAncientCore();
  const VAL_2P = [0, 100, 325, 195, 510, 175, 20000, 0];
  const VAL_4P = [0, 100, 330, 520, 0, 0, 1400, 210];

  const CENTER_DIST = new Uint8Array(64);
  for (let sq = 0; sq < 64; sq++) {
    const r = sq >> 3, c = sq & 7;
    CENTER_DIST[sq] = Math.max(3 - r, r - 4) + Math.max(3 - c, c - 4);
  }

  function evaluate2P(state) {
    const b = state.board;
    let score = 0;
    const wkSq = state.kingSq[C.WHITE_2P], bkSq = state.kingSq[C.BLACK_2P];
    const wKr = wkSq >> 3, wKc = wkSq & 7, bKr = bkSq >> 3, bKc = bkSq & 7;

    for (let sq = 0; sq < 64; sq++) {
      const v = b[sq];
      if (v === 0) continue;
      const col = C.pColor(v), t = C.pType(v), r = sq >> 3, c = sq & 7;
      let val = VAL_2P[t];

      if (t === C.ASHVA || t === C.MANTRI || t === C.GAJA) val += (4 - CENTER_DIST[sq]) * 14;
      else if (t === C.SAINIK) {
        const adv = col === C.WHITE_2P ? (6 - r) : (r - 1);
        val += adv * adv * 5 + (4 - CENTER_DIST[sq]) * 4;
      }
      if (t !== C.RAJA) {
        const kr = col === C.WHITE_2P ? bKr : wKr, kc = col === C.WHITE_2P ? bKc : wKc;
        val += Math.round((VAL_2P[t] * 0.08) / (1 + Math.max(Math.abs(r - kr), Math.abs(c - kc))));
      }
      score += col === C.WHITE_2P ? val : -val;
    }
    return state.turn === C.WHITE_2P ? score : -score;
  }

  function alphaBeta2P(state, depth, alpha, beta) {
    const moves = C.generateLegalMoves(state);
    if (moves.length === 0) return C.inCheck2P(state, state.turn) ? -29000 - depth : 0;
    if (depth === 0) return evaluate2P(state);

    moves.sort((a, b) => {
      const ca = state.board[(a >> 6) & 63] ? VAL_2P[C.pType(state.board[(a >> 6) & 63])] : 0;
      const cb = state.board[(b >> 6) & 63] ? VAL_2P[C.pType(state.board[(b >> 6) & 63])] : 0;
      return cb - ca;
    });

    let best = -30000;
    for (const m of moves) {
      const next = C.cloneState(state);
      C.applyMove(next, m);
      const s = -alphaBeta2P(next, depth - 1, -beta, -alpha);
      if (s > best) best = s;
      if (s > alpha) alpha = s;
      if (alpha >= beta) break;
    }
    return best;
  }

  function evaluate4P(state, myColor) {
    const myTeam = C.TEAM_4P[myColor], myAlly = C.ALLY_4P[myColor], b = state.board;
    let util = 0;
    const enemyKings = [];
    for (let sq = 0; sq < 64; sq++) {
      const v = b[sq];
      if (v && C.pType(v) === C.RAJA && C.TEAM_4P[C.pColor(v)] !== myTeam) enemyKings.push([sq >> 3, sq & 7]);
    }
    for (let sq = 0; sq < 64; sq++) {
      const v = b[sq];
      if (v === 0) continue;
      const col = C.pColor(v), t = C.pType(v), r = sq >> 3, c = sq & 7;
      let val = VAL_4P[t] + (4 - CENTER_DIST[sq]) * 9;

      if (C.TEAM_4P[col] === myTeam && t !== C.RAJA && enemyKings.length > 0) {
        let minD = 9;
        for (const [kr, kc] of enemyKings) {
          const d = Math.max(Math.abs(r - kr), Math.abs(c - kc));
          if (d < minD) minD = d;
        }
        val += Math.round(65 / (1 + minD));
      }
      if (col === myColor && t === C.RAJA && !state.singhasana[myColor]) {
        const tSq = C.THRONE_SQ[myAlly];
        val += Math.round(45 / (1 + Math.max(Math.abs(r - (tSq >> 3)), Math.abs(c - (tSq & 7)))));
      }
      if (col === myColor) util += val;
      else if (C.TEAM_4P[col] === myTeam) util += val * 0.85;
      else util -= val;
    }
    if (state.singhasana[myColor]) util += 180;
    return util;
  }

  function findBestMove(state) {
    if (state.ruleMode === 'chaturanga') {
      const moves = C.generateLegalMoves(state);
      if (moves.length === 0) return null;
      let bestMove = moves[0], bestScore = -32000;
      for (const m of moves) {
        const next = C.cloneState(state);
        C.applyMove(next, m);
        const s = -alphaBeta2P(next, 2, -32000, 32000);
        if (s > bestScore) { bestScore = s; bestMove = m; }
      }
      return bestMove;
    }

    const myColor = state.turn, moves = C.generateLegalMoves(state);
    if (moves.length === 0) return null;

    let bestMove = moves[0], bestVal = -999999;
    for (const m of moves) {
      const next = C.cloneState(state);
      const res = C.applyMove(next, m);
      let val = evaluate4P(next, myColor);
      if (res.vrihannaukaSqs.length > 0) val += 350;
      if (res.captured && C.pType(res.captured) === C.RAJA) val += 1500;

      if (state.ruleMode === 'chaturaji_free') {
        const oppMoves = C.generateLegalMoves(next);
        if (oppMoves.length > 0) {
          let worst = 999999;
          for (let i = 0; i < Math.min(oppMoves.length, 16); i++) {
            const n2 = C.cloneState(next);
            C.applyMove(n2, oppMoves[i]);
            const v2 = evaluate4P(n2, myColor);
            if (v2 < worst) worst = v2;
          }
          val = worst;
        }
      } else {
        let expVal = 0;
        for (const d of [2, 3, 4, 5]) {
          const dMoves = C.generateLegalMoves(next, d);
          if (dMoves.length === 0) expVal += 0.25 * val;
          else {
            let worst = 999999;
            for (const dm of dMoves) {
              const n2 = C.cloneState(next);
              C.applyMove(n2, dm);
              const v2 = evaluate4P(n2, myColor);
              if (v2 < worst) worst = v2;
            }
            expVal += 0.25 * worst;
          }
        }
        val = expVal;
      }
      if (val > bestVal) { bestVal = val; bestMove = m; }
    }
    return bestMove;
  }

  self.onmessage = function (e) {
    const { state, reqId } = e.data;
    state.board = new Uint8Array(state.board);
    self.postMessage({ move: findBestMove(state), reqId });
  };
}

/* ============================================================================
3. PROCEDURAL WEB AUDIO ENGINE
   ============================================================================ */
class SoundFX {
  constructor() { this.ctx = null; }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  play(type) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.connect(gain); gain.connect(this.ctx.destination);
    if (type === 'move') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t); osc.frequency.exponentialRampToValueAtTime(65, t + 0.08);
      gain.gain.setValueAtTime(0.24, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.start(t); osc.stop(t + 0.09);
    } else if (type === 'capture') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, t); osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      gain.gain.setValueAtTime(0.28, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.start(t); osc.stop(t + 0.15);
    } else if (type === 'dice') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(280, t); osc.frequency.exponentialRampToValueAtTime(120, t + 0.12);
      gain.gain.setValueAtTime(0.14, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.start(t); osc.stop(t + 0.13);
    } else if (type === 'gameover') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, t); osc.frequency.setValueAtTime(330, t + 0.15); osc.frequency.setValueAtTime(220, t + 0.3);
      gain.gain.setValueAtTime(0.24, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.start(t); osc.stop(t + 0.55);
    }
  }
}

/* ============================================================================
4. 3D BOARD, CLICKABLE 3D PĀŚAKA DIE, PHYSICS & RESPONSIVE CONTROLLER
   ============================================================================ */
(function initApp() {
  const C = createAncientCore();
  const sfx = new SoundFX();

  const workerBlob = new Blob(
    [createAncientCore.toString() + '\n(' + ancientWorkerMain.toString() + ')();'],
    { type: 'application/javascript' }
  );
  const aiWorker = new Worker(URL.createObjectURL(workerBlob));

  let ruleMode = 'chaturanga';
  let playMode = 'ai';
  let matchStarted = false;
  let state = C.createInitialState(ruleMode);
  let legalMovesCache = [];
  let selectedSq = -1;
  let lastMove = null;
  let gameOver = false;
  let aiThinking = false;
  let aiRequestId = 0;

  // --- Three.js Scene ---
  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0e14, 0.016);

  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2.08;
  controls.minDistance = 6.0;
  controls.maxDistance = 30.0;
  controls.target.set(0, 0.1, 0);

  scene.add(new THREE.AmbientLight(0xdce6f7, 0.65));
  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.15);
  keyLight.position.set(7, 15, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 36;
  const d = 7.2;
  keyLight.shadow.camera.left = -d; keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d; keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7aa2f7, 0.45);
  rimLight.position.set(-8, 8, -9);
  scene.add(rimLight);

  function makeWoodTexture(baseHex, grainHex) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = grainHex; ctx.globalAlpha = 0.22;
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      const y = Math.random() * 256;
      ctx.lineWidth = 1 + Math.random() * 2.4;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 14, 170, y + (Math.random() - 0.5) * 14, 256, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const lightWoodMat = new THREE.MeshStandardMaterial({ map: makeWoodTexture('#ebd8b7', '#c5a474'), roughness: 0.55, metalness: 0.04 });
  const darkWoodMat  = new THREE.MeshStandardMaterial({ map: makeWoodTexture('#5c3a24', '#331c0e'), roughness: 0.58, metalness: 0.05 });
  const frameMat     = new THREE.MeshStandardMaterial({ map: makeWoodTexture('#24150e', '#0d0704'), roughness: 0.42, metalness: 0.14 });
  const goldTrimMat  = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.85 });

  const MAT_2P = {
    [C.WHITE_2P]: new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.25, metalness: 0.06 }),
    [C.BLACK_2P]: new THREE.MeshStandardMaterial({ color: 0x1b1f29, roughness: 0.24, metalness: 0.32 })
  };
  const MAT_4P = {
    [C.RED]:    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.18 }),
    [C.GREEN]:  new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.28, metalness: 0.18 }),
    [C.YELLOW]: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.22 }),
    [C.BLACK]:  new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.24, metalness: 0.35 })
  };

  // --- Board ---
  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.40, 9.2), frameMat);
  frameMesh.position.y = -0.22; frameMesh.receiveShadow = true;
  boardGroup.add(frameMesh);

  const trimMesh = new THREE.Mesh(new THREE.BoxGeometry(8.18, 0.40, 8.18), goldTrimMat);
  trimMesh.position.y = -0.21; trimMesh.receiveShadow = true;
  boardGroup.add(trimMesh);

  const tableMesh = new THREE.Mesh(
    new THREE.CircleGeometry(19, 64),
    new THREE.MeshStandardMaterial({ color: 0x0d1119, roughness: 0.78, metalness: 0.18 })
  );
  tableMesh.rotation.x = -Math.PI / 2; tableMesh.position.y = -0.43; tableMesh.receiveShadow = true;
  scene.add(tableMesh);

  function sqToWorld(sq) { return new THREE.Vector3((sq & 7) - 3.5, 0, (sq >> 3) - 3.5); }

  const squareMeshes = [];
  const sqGeo = new THREE.BoxGeometry(0.99, 0.10, 0.99);
  for (let sq = 0; sq < 64; sq++) {
    const r = sq >> 3, c = sq & 7;
    const mesh = new THREE.Mesh(sqGeo, ((r + c) & 1) === 0 ? lightWoodMat : darkWoodMat);
    mesh.position.set(c - 3.5, -0.05, r - 3.5);
    mesh.receiveShadow = true;
    mesh.userData = { type: 'square', sq };
    boardGroup.add(mesh);
    squareMeshes[sq] = mesh;
  }

  const highlightGroup = new THREE.Group();
  scene.add(highlightGroup);

  function createRing(innerR, outerR, colorHex, opacity = 0.88) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(innerR, outerR, 32),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity, side: THREE.DoubleSide })
    );
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.014;
    return mesh;
  }

  function createTileOverlay(colorHex, opacity = 0.36) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.97, 0.97),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity })
    );
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.008;
    return mesh;
  }

  // --- Sculpted Pieces ---
  function latheProfile(pts) {
    return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24);
  }

  function buildPieceMesh(packedVal) {
    const col = C.pColor(packedVal), type = C.pType(packedVal);
    const mat = ruleMode === 'chaturanga' ? MAT_2P[col] : MAT_4P[col];
    const g = new THREE.Group();
    const addPart = (geo, m = mat, y = 0) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.y = y; mesh.castShadow = true; mesh.receiveShadow = true;
      g.add(mesh); return mesh;
    };

    addPart(new THREE.TorusGeometry(0.30, 0.018, 10, 24), goldTrimMat, 0.08).rotation.x = Math.PI / 2;

    if (type === C.SAINIK) {
      addPart(latheProfile([[0,0],[0.30,0],[0.30,0.08],[0.22,0.16],[0.14,0.44],[0.18,0.50],[0.10,0.56],[0,0.56]]));
      addPart(new THREE.SphereGeometry(0.15, 18, 18), mat, 0.70);
    } else if (type === C.RATHA) {
      addPart(latheProfile([[0,0],[0.34,0],[0.34,0.09],[0.26,0.18],[0.19,0.66],[0.25,0.76],[0.25,0.90],[0,0.90]]));
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const m = addPart(new THREE.BoxGeometry(0.10, 0.13, 0.08), mat, 0.97);
        m.position.x = Math.cos(ang) * 0.19; m.position.z = Math.sin(ang) * 0.19; m.rotation.y = -ang;
      }
    } else if (type === C.GAJA) {
      addPart(latheProfile([[0,0],[0.35,0],[0.35,0.10],[0.27,0.22],[0.22,0.62],[0.28,0.76],[0.22,0.94],[0,0.98]]));
      addPart(new THREE.SphereGeometry(0.16, 18, 18), goldTrimMat, 1.02);
      const t1 = addPart(new THREE.ConeGeometry(0.035, 0.24, 10), goldTrimMat, 0.65);
      t1.position.set(0.14, 0.62, 0.20); t1.rotation.x = Math.PI / 3;
      const t2 = addPart(new THREE.ConeGeometry(0.035, 0.24, 10), goldTrimMat, 0.65);
      t2.position.set(-0.14, 0.62, 0.20); t2.rotation.x = Math.PI / 3;
    } else if (type === C.ASHVA) {
      addPart(latheProfile([[0,0],[0.34,0],[0.34,0.09],[0.25,0.20],[0.19,0.34],[0,0.34]]));
      const shape = new THREE.Shape();
      shape.moveTo(-0.15, 0.28); shape.quadraticCurveTo(-0.21, 0.64, -0.05, 0.94);
      shape.lineTo(0.06, 1.05); shape.lineTo(0.10, 0.92);
      shape.quadraticCurveTo(0.26, 0.84, 0.24, 0.65); shape.lineTo(0.13, 0.61);
      shape.quadraticCurveTo(0.10, 0.48, 0.17, 0.28); shape.closePath();
      const ext = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3 });
      ext.center();
      addPart(ext, mat, 0.66).rotation.y = Math.PI / 2;
    } else if (type === C.NAUKA) {
      addPart(latheProfile([[0,0],[0.32,0],[0.32,0.08],[0.24,0.16],[0,0.16]]));
      addPart(new THREE.BoxGeometry(0.26, 0.20, 0.62), mat, 0.28);
      addPart(new THREE.CylinderGeometry(0.025, 0.03, 0.75, 10), goldTrimMat, 0.68);
      addPart(new THREE.BoxGeometry(0.36, 0.38, 0.04), goldTrimMat, 0.72).position.z = 0.04;
    } else if (type === C.MANTRI) {
      addPart(latheProfile([[0,0],[0.34,0],[0.34,0.09],[0.25,0.19],[0.16,0.74],[0.22,0.86],[0.14,0.98],[0,1.02]]));
      addPart(new THREE.SphereGeometry(0.08, 16, 16), goldTrimMat, 1.09);
    } else if (type === C.RAJA) {
      addPart(latheProfile([[0,0],[0.38,0],[0.38,0.10],[0.29,0.22],[0.18,0.88],[0.26,1.00],[0.18,1.12],[0.24,1.28],[0,1.30]]));
      addPart(new THREE.ConeGeometry(0.11, 0.28, 12), goldTrimMat, 1.44);
      addPart(new THREE.TorusGeometry(0.20, 0.022, 8, 24), goldTrimMat, 1.24).rotation.x = Math.PI / 2;
    }
    g.userData = { type: 'piece', packedVal };
    return g;
  }

  // --- Clickable 3D Pāśaka Oblong 4-Sided Die ---
  const dieGroup = new THREE.Group();
  dieGroup.visible = false;
  dieGroup.position.set(0, 0, 5.35);
  scene.add(dieGroup);

  function makeDieFaceTex(num) {
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 80;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#f5e6c8'; ctx.fillRect(0, 0, 160, 80);
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 154, 74);
    ctx.fillStyle = '#1f140a'; ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 80, 42);
    return new THREE.CanvasTexture(cv);
  }
  const endMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.78 });
  const dieMats = [
    endMat, endMat,
    new THREE.MeshStandardMaterial({ map: makeDieFaceTex(2) }),
    new THREE.MeshStandardMaterial({ map: makeDieFaceTex(5) }),
    new THREE.MeshStandardMaterial({ map: makeDieFaceTex(3) }),
    new THREE.MeshStandardMaterial({ map: makeDieFaceTex(4) })
  ];
  const dieMesh = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.50, 0.50), dieMats);
  dieMesh.position.y = 0.26;
  dieMesh.castShadow = true;
  dieMesh.userData = { type: 'die' };
  dieGroup.add(dieMesh);

  // Glowing clickable ring beneath the die
  const dieGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.92, 32),
    new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  dieGlowRing.rotation.x = -Math.PI / 2;
  dieGlowRing.position.y = -0.38;
  dieGlowRing.userData = { type: 'die' };
  dieGroup.add(dieGlowRing);

  const dieAnim = { active: false, t: 0, dur: 0.55, targetRotX: 0, onDone: null };

  function rollPasakaDie(onDone) {
    const result = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
    const rotMap = { 2: 0, 3: -Math.PI / 2, 5: Math.PI, 4: Math.PI / 2 };
    dieGroup.visible = true;
    dieAnim.active = true;
    dieAnim.t = 0;
    dieAnim.targetRotX = rotMap[result] + Math.PI * 4;
    dieAnim.onDone = () => onDone(result);
    sfx.play('dice');
  }

  // --- Physics & Responsive FOV Camera Framing ---
  const pieceMeshes = new Array(64).fill(null);
  const activeKinematics = [];
  const flyingCaptures = [];
  const GRAVITY = 18.0;
  const camSpring = { active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), targetPos: new THREE.Vector3(), stiffness: 36.0 };

  function computeOptimalCamDistance() {
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const boardSpan = ruleMode === 'chaturaji_dice' ? 11.4 : 10.2;
    const distV = (boardSpan / 2) / Math.tan(vFov / 2);
    const distH = (boardSpan / 2) / Math.tan(hFov / 2);
    return Math.max(11.8, Math.min(25.5, Math.max(distV, distH) * 1.06));
  }

  function animateCameraTo(dirX, dirZ) {
    const dist = computeOptimalCamDistance();
    const len = Math.hypot(dirX, dirZ) || 1;
    camSpring.pos.copy(camera.position);
    camSpring.vel.set(0, 0, 0);
    camSpring.targetPos.set((dirX / len) * dist * 0.68, dist * 0.78, (dirZ / len) * dist * 0.68);
    camSpring.active = true;
  }

  function rebuildBoardMeshes() {
    for (let sq = 0; sq < 64; sq++) {
      if (pieceMeshes[sq]) { scene.remove(pieceMeshes[sq]); pieceMeshes[sq] = null; }
      const v = state.board[sq];
      if (v !== 0) {
        const mesh = buildPieceMesh(v);
        mesh.position.copy(sqToWorld(sq));
        mesh.userData.sq = sq;
        scene.add(mesh);
        pieceMeshes[sq] = mesh;
      }
    }
    activeKinematics.length = 0;
  }

  function launchCapturedPiece(mesh, impactDir) {
    const dir = impactDir.lengthSq() > 0.001 ? impactDir.clone().normalize() : new THREE.Vector3(0, 1, 0);
    flyingCaptures.push({
      mesh,
      vel: new THREE.Vector3(dir.x * 3.5 + (Math.random() - 0.5) * 1.5, 4.8, dir.z * 3.5 + (Math.random() - 0.5) * 1.5),
      omega: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 12),
      life: 0
    });
  }

  function animateMove3D(move, movedVal, res) {
    const from = move & 63, to = (move >> 6) & 63, promo = (move >> 12) & 7;
    const movingMesh = pieceMeshes[from], startPos = sqToWorld(from), endPos = sqToWorld(to);
    const impactDir = endPos.clone().sub(startPos);

    if (pieceMeshes[to]) { launchCapturedPiece(pieceMeshes[to], impactDir); pieceMeshes[to] = null; }
    for (const vSq of res.vrihannaukaSqs) {
      if (pieceMeshes[vSq]) { launchCapturedPiece(pieceMeshes[vSq], new THREE.Vector3(0, 1, 0)); pieceMeshes[vSq] = null; }
    }

    pieceMeshes[from] = null;
    let finalMesh = movingMesh;
    if (promo) {
      if (movingMesh) scene.remove(movingMesh);
      finalMesh = buildPieceMesh(C.pack(C.pColor(movedVal), promo));
      finalMesh.position.copy(startPos);
      scene.add(finalMesh);
    }
    if (finalMesh) {
      finalMesh.userData.sq = to;
      pieceMeshes[to] = finalMesh;
      const t = C.pType(movedVal);
      const isJumper = (t === C.ASHVA) || (t === C.NAUKA) || (ruleMode === 'chaturanga' && t === C.GAJA);
      const v0y = Math.sqrt(2 * GRAVITY * (isJumper ? 1.55 : 0.25));
      activeKinematics.push({
        mesh: finalMesh, start: startPos, end: endPos,
        isParabolic: isJumper, v0y, t: 0,
        duration: isJumper ? (2 * v0y) / GRAVITY : 0.28,
        settling: false, springY: 0, springVy: -2.0
      });
    }
  }

  function renderHighlights() {
    while (highlightGroup.children.length) highlightGroup.remove(highlightGroup.children[0]);
    if (lastMove !== null) {
      const o1 = createTileOverlay(0xd4af37, 0.34); o1.position.copy(sqToWorld(lastMove & 63)).setY(0.008);
      const o2 = createTileOverlay(0xd4af37, 0.44); o2.position.copy(sqToWorld((lastMove >> 6) & 63)).setY(0.008);
      highlightGroup.add(o1, o2);
    }
    if (ruleMode === 'chaturanga' && C.inCheck2P(state, state.turn)) {
      const chk = createTileOverlay(0xef4444, 0.58);
      chk.position.copy(sqToWorld(state.kingSq[state.turn])).setY(0.01);
      highlightGroup.add(chk);
    }
    if (selectedSq !== -1) {
      const sel = createTileOverlay(0x38bdf8, 0.48);
      sel.position.copy(sqToWorld(selectedSq)).setY(0.011);
      highlightGroup.add(sel);
      for (const m of legalMovesCache.filter(mv => (mv & 63) === selectedSq)) {
        const to = (m >> 6) & 63;
        const ring = state.board[to] !== 0 ? createRing(0.32, 0.44, 0xef4444, 0.92) : createRing(0.11, 0.21, 0x10b981, 0.9);
        ring.position.copy(sqToWorld(to)).setY(0.015);
        highlightGroup.add(ring);
      }
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('event-toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3600);
  }

  function isHumanTurn() {
    if (playMode === 'pvp') return true;
    return ruleMode === 'chaturanga' ? state.turn === C.WHITE_2P : state.turn === C.RED;
  }

  function updateUI() {
    const dot = document.getElementById('turn-dot');
    const txt = document.getElementById('turn-text');
    const badge = document.getElementById('dice-badge');

    if (ruleMode === 'chaturanga') {
      dot.className = 'turn-dot ' + (state.turn === C.WHITE_2P ? 'white' : 'black');
      const chk = C.inCheck2P(state, state.turn) ? ' (Check)' : '';
      txt.textContent = (state.turn === C.WHITE_2P ? 'White' : 'Black') + chk;
      badge.classList.add('hidden');
      dieGroup.visible = false;
    } else {
      const cls = ['red', 'green', 'yellow', 'black'][state.turn];
      dot.className = 'turn-dot ' + cls;
      txt.textContent = C.COLOR_NAMES_4P[state.turn];
      if (ruleMode === 'chaturaji_dice') {
        dieGroup.visible = true;
        badge.classList.remove('hidden');
        const map = { 2: '2 · Ship', 3: '3 · Horse', 4: '4 · Elephant', 5: '5 · Raja/Sainik' };
        badge.textContent = state.dice ? map[state.dice] : (isHumanTurn() ? 'Tap Die' : 'Rolling...');
      } else {
        badge.classList.add('hidden');
        dieGroup.visible = false;
      }
    }
  }

  function handleHumanDieRoll() {
    if (!isHumanTurn() || state.dice !== null || dieAnim.active || gameOver) return;
    rollPasakaDie((val) => {
      state.dice = val;
      legalMovesCache = C.generateLegalMoves(state);
      updateUI();
      if (legalMovesCache.length === 0) {
        showToast(`Rolled ${val} — no legal moves! Turn skipped.`);
        setTimeout(() => {
          C.advanceTurn4P(state);
          updateUI();
          if (!isHumanTurn()) triggerAITurn();
        }, 1000);
      }
    });
  }

  // --- Pointer / Raycasting (Board, Pieces & 3D Die) ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    camSpring.active = false;
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!matchStarted || Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 8) return;
    if (gameOver || aiThinking || dieAnim.active || !isHumanTurn()) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    // 1. Check if 3D Pāśaka die was clicked
    if (ruleMode === 'chaturaji_dice' && dieGroup.visible) {
      const dieHits = raycaster.intersectObjects([dieMesh, dieGlowRing], true);
      if (dieHits.length > 0) {
        handleHumanDieRoll();
        return;
      }
    }

    if (ruleMode === 'chaturaji_dice' && state.dice === null) {
      showToast('Click the 3D die to roll!');
      return;
    }

    // 2. Check board squares & pieces
    const hits = raycaster.intersectObjects([...pieceMeshes.filter(Boolean), ...squareMeshes], true);
    if (!hits.length) return;
    let obj = hits[0].object;
    while (obj && obj.userData.sq === undefined && obj.parent) obj = obj.parent;
    const sq = obj ? obj.userData.sq : undefined;
    if (sq === undefined) return;

    if (selectedSq !== -1) {
      const m = legalMovesCache.find(mv => (mv & 63) === selectedSq && ((mv >> 6) & 63) === sq);
      if (m !== undefined) { commitMove(m); return; }
    }

    const v = state.board[sq];
    const canSelect = v !== 0 && (
      (ruleMode === 'chaturanga' && C.pColor(v) === state.turn) ||
      (ruleMode !== 'chaturanga' && state.controller[C.pColor(v)] === state.turn)
    );
    selectedSq = canSelect ? (selectedSq === sq ? -1 : sq) : -1;
    renderHighlights();
  });

  function commitMove(move) {
    const movedVal = state.board[move & 63];
    const res = C.applyMove(state, move);
    animateMove3D(move, movedVal, res);

    lastMove = move;
    selectedSq = -1;
    if (res.events.length > 0) showToast(res.events[0]);
    sfx.play(res.captured ? 'capture' : 'move');

    if (ruleMode === 'chaturanga') {
      legalMovesCache = C.generateLegalMoves(state);
      if (legalMovesCache.length === 0) {
        gameOver = true;
        sfx.play('gameover');
        const chk = C.inCheck2P(state, state.turn);
        document.getElementById('gameover-title').textContent = chk ? 'Checkmate' : 'Stalemate';
        document.getElementById('gameover-sub').textContent = chk
          ? (state.turn === C.WHITE_2P ? 'Black wins!' : 'White wins!')
          : 'Draw — no legal moves.';
        document.getElementById('gameover-modal').classList.remove('hidden');
      }
    } else {
      const win = C.checkWinner4P(state);
      if (win) {
        gameOver = true;
        sfx.play('gameover');
        document.getElementById('gameover-title').textContent = win.title;
        document.getElementById('gameover-sub').textContent = win.sub;
        document.getElementById('gameover-modal').classList.remove('hidden');
      } else {
        legalMovesCache = ruleMode === 'chaturaji_free' ? C.generateLegalMoves(state) : [];
      }
    }

    renderHighlights();
    updateUI();

    if (!gameOver) {
      if (playMode === 'pvp' && ruleMode === 'chaturanga') {
        animateCameraTo(0, state.turn === C.WHITE_2P ? 1 : -1);
      }
      if (!isHumanTurn()) triggerAITurn();
    }
  }

  function triggerAITurn() {
    if (gameOver) return;
    if (ruleMode === 'chaturaji_dice') {
      rollPasakaDie((val) => {
        state.dice = val;
        legalMovesCache = C.generateLegalMoves(state);
        updateUI();
        if (legalMovesCache.length === 0) {
          showToast(`${C.COLOR_NAMES_4P[state.turn]} rolled ${val} — no moves.`);
          setTimeout(() => {
            C.advanceTurn4P(state);
            updateUI();
            if (!isHumanTurn()) triggerAITurn();
          }, 900);
          return;
        }
        requestAIMove();
      });
    } else {
      requestAIMove();
    }
  }

  function requestAIMove() {
    aiThinking = true;
    const reqId = ++aiRequestId;
    aiWorker.postMessage({ state: C.cloneState(state), reqId });
  }

  aiWorker.onmessage = function (e) {
    const { move, reqId } = e.data;
    if (reqId !== aiRequestId) return;
    aiThinking = false;
    if (move !== null && !gameOver && !isHumanTurn()) commitMove(move);
  };

  function startMatch() {
    matchStarted = true;
    aiRequestId++;
    aiThinking = false;
    gameOver = false;
    selectedSq = -1;
    lastMove = null;
    state = C.createInitialState(ruleMode);
    legalMovesCache = ruleMode === 'chaturaji_dice' ? [] : C.generateLegalMoves(state);

    document.getElementById('setup-modal').classList.add('hidden');
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('top-hud').classList.remove('hidden');

    for (const f of flyingCaptures) scene.remove(f.mesh);
    flyingCaptures.length = 0;

    rebuildBoardMeshes();
    renderHighlights();
    updateUI();

    if (ruleMode === 'chaturanga') animateCameraTo(0, 1);
    else animateCameraTo(0.25, 1);
  }

  function openSetupModal() {
    aiRequestId++;
    aiThinking = false;
    matchStarted = false;
    document.getElementById('top-hud').classList.add('hidden');
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('setup-modal').classList.remove('hidden');
  }

  // --- Setup Modal & HUD Listeners ---
  document.querySelectorAll('.opt-btn[data-rule]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.opt-btn[data-rule]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      ruleMode = btn.dataset.rule;
    });
  });

  document.querySelectorAll('.opt-btn[data-play]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.opt-btn[data-play]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      playMode = btn.dataset.play;
    });
  });

  document.getElementById('btn-start').addEventListener('click', startMatch);
  document.getElementById('btn-restart').addEventListener('click', openSetupModal);
  document.getElementById('btn-rematch').addEventListener('click', openSetupModal);

  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    if (matchStarted) animateCameraTo(ruleMode === 'chaturanga' ? 0 : 0.25, 1);
  });

  // --- 60 FPS Physics & Render Loop ---
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const now = performance.now() * 0.001;

    if (camSpring.active) {
      const k = camSpring.stiffness, c = 2 * Math.sqrt(k);
      const disp = camSpring.pos.clone().sub(camSpring.targetPos);
      const acc = disp.multiplyScalar(-k).add(camSpring.vel.clone().multiplyScalar(-c));
      camSpring.vel.add(acc.multiplyScalar(dt));
      camSpring.pos.add(camSpring.vel.clone().multiplyScalar(dt));
      camera.position.copy(camSpring.pos);
      if (camSpring.pos.distanceTo(camSpring.targetPos) < 0.02 && camSpring.vel.length() < 0.02) {
        camera.position.copy(camSpring.targetPos);
        camSpring.active = false;
      }
    }

    // 3D Die Animation & Clickable Pulse
    if (dieAnim.active) {
      dieAnim.t += dt;
      const u = Math.min(1, dieAnim.t / dieAnim.dur);
      const ease = 1 - Math.pow(1 - u, 3);
      dieMesh.rotation.x = dieAnim.targetRotX * ease;
      dieMesh.position.y = 0.26 + Math.abs(Math.sin(u * Math.PI * 2)) * 1.15 * (1 - u);
      if (u >= 1) {
        dieAnim.active = false;
        dieMesh.position.y = 0.26;
        if (dieAnim.onDone) dieAnim.onDone();
      }
    } else if (matchStarted && ruleMode === 'chaturaji_dice' && isHumanTurn() && state.dice === null && !gameOver) {
      dieMesh.position.y = 0.34 + Math.sin(now * 6) * 0.07;
      dieGlowRing.visible = true;
      dieGlowRing.material.opacity = 0.45 + Math.sin(now * 6) * 0.35;
    } else {
      dieMesh.position.y = 0.26;
      dieGlowRing.visible = false;
    }

    for (let i = activeKinematics.length - 1; i >= 0; i--) {
      const k = activeKinematics[i];
      if (!k.settling) {
        k.t += dt;
        const u = Math.min(1, k.t / k.duration);
        const s = u * u * (3 - 2 * u);
        k.mesh.position.x = k.start.x + (k.end.x - k.start.x) * s;
        k.mesh.position.z = k.start.z + (k.end.z - k.start.z) * s;
        if (k.isParabolic) {
          const ty = u * k.duration;
          k.mesh.position.y = Math.max(0, k.v0y * ty - 0.5 * GRAVITY * ty * ty);
        } else {
          k.mesh.position.y = Math.sin(u * Math.PI) * 0.14;
        }
        if (u >= 1) { k.mesh.position.set(k.end.x, 0, k.end.z); k.settling = true; }
      } else {
        const stiff = 260, damp = 2 * Math.sqrt(stiff);
        k.springVy += (-stiff * k.springY - damp * k.springVy) * dt;
        k.springY += k.springVy * dt;
        k.mesh.position.y = Math.max(0, -k.springY * 0.06);
        if (Math.abs(k.springY) < 0.002 && Math.abs(k.springVy) < 0.01) {
          k.mesh.position.y = 0; activeKinematics.splice(i, 1);
        }
      }
    }

    if (selectedSq !== -1 && pieceMeshes[selectedSq] && activeKinematics.length === 0) {
      pieceMeshes[selectedSq].position.y = 0.22 + Math.sin(now * 6) * 0.06;
    }

    for (let i = flyingCaptures.length - 1; i >= 0; i--) {
      const f = flyingCaptures[i];
      f.life += dt; f.vel.y -= GRAVITY * dt;
      f.mesh.position.addScaledVector(f.vel, dt);
      f.mesh.rotation.x += f.omega.x * dt; f.mesh.rotation.y += f.omega.y * dt; f.mesh.rotation.z += f.omega.z * dt;
      if (f.mesh.position.y < -0.4 && f.life > 0.4) {
        f.mesh.position.y = -0.4; f.vel.y *= -0.35; f.vel.x *= 0.72; f.vel.z *= 0.72;
      }
      if (f.life > 1.8) {
        f.mesh.scale.multiplyScalar(0.88);
        if (f.mesh.scale.x < 0.05) { scene.remove(f.mesh); flyingCaptures.splice(i, 1); }
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }

  // Initial background board preview behind setup modal
  rebuildBoardMeshes();
  animateCameraTo(0, 1);
  animate();
})();