export class Tournament {
    constructor(characters) {
        this.originalCharacters = [...characters];
        this.characters = [...characters];
        this.shuffle();
        this.rounds = [];
        this.currentRound = 0;
        this.currentMatch = 0;
        this.champion = null;
        this.started = false;
        this.generateBracket();
    }

    shuffle() {
        for (let i = this.characters.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.characters[i], this.characters[j]] = [this.characters[j], this.characters[i]];
        }
    }

    generateBracket() {
        // For 12 characters: need to get to power of 2
        // 16 slots -> 4 byes in round 1
        // Or: first round has 12-8=4 matches (8 fighters), 4 get byes
        // Winners of 4 matches + 4 byes = 8, then quarterfinals, semis, final
        const n = this.characters.length;
        const nextPow2 = Math.pow(2, Math.ceil(Math.log2(n)));
        const byes = nextPow2 - n;

        const round1 = [];
        let idx = 0;

        // First, create matches for fighters that need to play
        const playCount = n - byes; // 8 fighters play in first round
        for (let i = 0; i < playCount / 2; i++) {
            round1.push({
                fighter1: this.characters[idx++],
                fighter2: this.characters[idx++],
                winner: null,
                bye: false
            });
        }

        // Then byes
        for (let i = 0; i < byes; i++) {
            round1.push({
                fighter1: this.characters[idx++],
                fighter2: null,
                winner: this.characters[idx - 1], // Auto-win
                bye: true
            });
        }

        this.rounds = [round1];

        // Generate subsequent empty rounds
        let matchCount = round1.length;
        while (matchCount > 1) {
            const nextRound = [];
            for (let i = 0; i < Math.floor(matchCount / 2); i++) {
                nextRound.push({
                    fighter1: null,
                    fighter2: null,
                    winner: null,
                    bye: false
                });
            }
            this.rounds.push(nextRound);
            matchCount = nextRound.length;
        }
    }

    getCurrentMatch() {
        if (this.currentRound >= this.rounds.length) return null;
        const round = this.rounds[this.currentRound];

        // Find next unplayed non-bye match (pure read, no side effects)
        for (let i = this.currentMatch; i < round.length; i++) {
            const match = round[i];
            if (!match.bye && match.winner === null) {
                return match;
            }
        }

        return null;
    }

    advanceToNextMatch() {
        if (this.currentRound >= this.rounds.length) return;
        const round = this.rounds[this.currentRound];

        // Skip past completed/bye matches
        while (this.currentMatch < round.length) {
            const match = round[this.currentMatch];
            if (!match.bye && match.winner === null) {
                return; // Found next playable match
            }
            this.currentMatch++;
        }

        // All matches in this round are done, advance round
        this.advanceRound();
        if (this.currentRound < this.rounds.length) {
            this.advanceToNextMatch(); // Recurse to skip byes in new round
        }
    }

    advanceRound() {
        const round = this.rounds[this.currentRound];
        const nextRoundIdx = this.currentRound + 1;

        if (nextRoundIdx >= this.rounds.length) {
            // Tournament is over
            this.champion = round[0].winner;
            this.currentRound = this.rounds.length; // Prevent infinite recursion in advanceToNextMatch
            return;
        }

        // Fill next round with winners
        const nextRound = this.rounds[nextRoundIdx];
        for (let i = 0; i < round.length; i++) {
            const matchIdx = Math.floor(i / 2);
            if (i % 2 === 0) {
                nextRound[matchIdx].fighter1 = round[i].winner;
            } else {
                nextRound[matchIdx].fighter2 = round[i].winner;
            }
        }

        this.currentRound = nextRoundIdx;
        this.currentMatch = 0;
    }

    setMatchWinner(winnerChar) {
        const round = this.rounds[this.currentRound];
        const match = round[this.currentMatch];
        match.winner = winnerChar;
        this.currentMatch++;
        // Advance past any byes or completed matches to position for next getCurrentMatch call
        this.advanceToNextMatch();
    }

    isComplete() {
        return this.champion !== null;
    }

    getRoundName(roundIdx) {
        const totalRounds = this.rounds.length;
        const fromEnd = totalRounds - 1 - roundIdx;
        switch (fromEnd) {
            case 0: return 'FINAL';
            case 1: return 'SEMIFINAL';
            case 2: return 'CUARTOS';
            default: return `RONDA ${roundIdx + 1}`;
        }
    }

    renderBracket(ctx, canvas, images, mousePos) {
        const W = canvas.width;
        const H = canvas.height;

        // Background
        const gradient = ctx.createLinearGradient(0, 0, 0, H);
        gradient.addColorStop(0, '#0a0a15');
        gradient.addColorStop(0.5, '#1a1a2e');
        gradient.addColorStop(1, '#0a0a15');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);

        // Title
        ctx.save();
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 15;
        ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.textAlign = 'center';
        ctx.fillText('TORNEO DE ELIMINACION', W / 2, 40);
        ctx.restore();
        ctx.textAlign = 'left';

        const totalRounds = this.rounds.length;
        const roundWidth = (W - 80) / totalRounds;
        const startX = 40;

        for (let r = 0; r < totalRounds; r++) {
            const round = this.rounds[r];
            const matchCount = round.length;
            const availableH = H - 110;
            const matchSpacing = availableH / matchCount;
            const rx = startX + r * roundWidth;

            // Round label
            ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = r === this.currentRound ? '#ffd700' : '#666';
            ctx.textAlign = 'center';
            ctx.fillText(this.getRoundName(r), rx + roundWidth / 2, 65);
            ctx.textAlign = 'left';

            for (let m = 0; m < matchCount; m++) {
                const match = round[m];
                const my = 80 + m * matchSpacing + matchSpacing / 2;
                const boxW = roundWidth - 20;
                const boxH = Math.min(60, matchSpacing - 10);

                // Match box
                const isCurrentMatch = r === this.currentRound && m === this.currentMatch && !match.winner && !match.bye;
                ctx.fillStyle = isCurrentMatch ? 'rgba(255, 200, 50, 0.1)' : 'rgba(255,255,255,0.03)';
                ctx.fillRect(rx + 5, my - boxH / 2, boxW, boxH);

                if (isCurrentMatch) {
                    ctx.strokeStyle = '#ffd700';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(rx + 5, my - boxH / 2, boxW, boxH);
                }

                // Fighter 1
                const f1Name = match.fighter1 ? match.fighter1.name : '???';
                const f1Color = match.winner === match.fighter1 && match.winner ? '#4caf50' :
                               (match.winner && match.winner !== match.fighter1) ? '#555' : '#ccc';
                ctx.font = '11px "Segoe UI", Arial, sans-serif';
                ctx.fillStyle = f1Color;
                ctx.fillText(f1Name, rx + 10, my - 3);

                if (!match.bye) {
                    // Divider
                    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(rx + 10, my + 2);
                    ctx.lineTo(rx + boxW, my + 2);
                    ctx.stroke();

                    // Fighter 2
                    const f2Name = match.fighter2 ? match.fighter2.name : '???';
                    const f2Color = match.winner === match.fighter2 && match.winner ? '#4caf50' :
                                   (match.winner && match.winner !== match.fighter2) ? '#555' : '#ccc';
                    ctx.fillStyle = f2Color;
                    ctx.fillText(f2Name, rx + 10, my + 15);
                } else {
                    ctx.font = '9px "Segoe UI", Arial, sans-serif';
                    ctx.fillStyle = '#555';
                    ctx.fillText('(pase)', rx + 10, my + 15);
                }

                // Connection lines to next round
                if (r < totalRounds - 1) {
                    const nextMatchIdx = Math.floor(m / 2);
                    const nextRound = this.rounds[r + 1];
                    const nextMatchCount = nextRound.length;
                    const nextMatchSpacing = availableH / nextMatchCount;
                    const nextMy = 80 + nextMatchIdx * nextMatchSpacing + nextMatchSpacing / 2;
                    const nextRx = startX + (r + 1) * roundWidth;

                    ctx.strokeStyle = match.winner ? 'rgba(100, 200, 100, 0.3)' : 'rgba(255,255,255,0.1)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(rx + 5 + boxW, my);
                    ctx.lineTo(nextRx + 5, nextMy);
                    ctx.stroke();
                }
            }
        }
    }
}
