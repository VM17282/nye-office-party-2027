import type { PlayerPublic, PublicRoomState } from '../../server/types';

export interface CertificateData {
  id: string;
  recipientName: string;
  avatar: string;
  badge: string;
  awardTitle: string;
  reason: string;
  roast: string;
  metaLine: string;
  roomCode: string;
}

const FUN_PROFILES: { title: string; badge: string; roast: string }[] = [
  {
    title: 'Official Vibe Contributor',
    badge: '✨',
    roast: 'Did not let the leaderboard stop them from bringing main-character energy to the call.',
  },
  {
    title: 'Certified Camera-On Survivor',
    badge: '📹',
    roast: 'Endured multiple rounds of "you are on mute" with unwavering dignity and festive spirit.',
  },
  {
    title: 'Department of Good Times MVP',
    badge: '🥂',
    roast: 'Officially excused from replying "Sounds good!" to at least one email in January.',
  },
  {
    title: 'Spirit of the Party Laureate',
    badge: '🎆',
    roast: 'Proved that winning is temporary, but roasting colleagues in Slides is forever.',
  },
  {
    title: 'Grand Duke of Festive Chaos',
    badge: '🕺',
    roast: 'Zero stress, maximum sparkles. Recommended for immediate promotion to Party Committee.',
  },
  {
    title: 'Honorary Chai & Confetti Inspector',
    badge: '☕',
    roast: 'Quality-tested the vibes thoroughly and approved them for fiscal year 2027.',
  },
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function buildFunCertificateForPlayer(
  player: PlayerPublic,
  rank: number,
  state: PublicRoomState,
): CertificateData {
  const profile = FUN_PROFILES[hashString(player.name + player.id) % FUN_PROFILES.length];
  const highlights: string[] = [];
  if (player.stats.tombolaWins > 0) highlights.push(`${player.stats.tombolaWins} Tambola win${player.stats.tombolaWins > 1 ? 's' : ''}`);
  if (player.stats.movieHits > 0) highlights.push(`${player.stats.movieHits} movie hit${player.stats.movieHits > 1 ? 's' : ''}`);
  if (player.stats.slideVotes > 0) highlights.push(`${player.stats.slideVotes} laugh vote${player.stats.slideVotes > 1 ? 's' : ''}`);
  if (player.stats.huntApproved > 0) highlights.push(`${player.stats.huntApproved} hunt clue${player.stats.huntApproved > 1 ? 's' : ''}`);
  if (player.stats.reactionsSent > 0) highlights.push(`${player.stats.reactionsSent} sparkle burst${player.stats.reactionsSent > 1 ? 's' : ''}`);

  const reason =
    highlights.length > 0
      ? `Finished #${rank} overall with ${player.score} pts (${highlights.join(' · ')}).`
      : `Finished #${rank} overall with ${player.score} pts and elite remote-party presence!`;

  return {
    id: `fun-${player.id}`,
    recipientName: player.name,
    avatar: player.avatar,
    badge: profile.badge,
    awardTitle: profile.title,
    reason,
    roast: profile.roast,
    metaLine: `${player.city || 'Remote'}  •  Rank #${rank} of ${state.players.length}  •  ${player.score} pts`,
    roomCode: state.code,
  };
}

export function buildAwardCertificate(
  award: PublicRoomState['awards'][number],
  state: PublicRoomState,
): CertificateData {
  const matchedPlayer = award.playerId ? state.players.find((p) => p.id === award.playerId) : undefined;
  const rank = matchedPlayer ? state.players.findIndex((p) => p.id === matchedPlayer.id) + 1 : 0;
  const metaLine = matchedPlayer
    ? `${matchedPlayer.city || 'Remote'}  •  Rank #${rank} of ${state.players.length}  •  ${matchedPlayer.score} pts`
    : `Cheers to 2027 Gala  •  Room ${state.code}`;

  return {
    id: `award-${award.title}-${award.playerName}`,
    recipientName: award.playerName,
    avatar: award.avatar,
    badge: award.badge,
    awardTitle: award.title,
    reason: award.reason,
    roast:
      award.roast ||
      'Technically official. Totally non-transferable. Proudly issued by the Committee of Mild Chaos.',
    metaLine,
    roomCode: state.code,
  };
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current) {
    if (lines.length >= maxLines - 1 && words.length > 0) {
      const remaining = text.slice(lines.join(' ').length).trim();
      let clipped = remaining;
      while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
        clipped = clipped.slice(0, -1);
      }
      lines.push(clipped !== remaining ? `${clipped.trim()}…` : remaining);
    } else {
      lines.push(current);
    }
  }
  return lines;
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = '#b98b3c';
  ctx.lineWidth = 3;

  // Outer L bracket
  ctx.beginPath();
  ctx.moveTo(0, 62);
  ctx.lineTo(0, 0);
  ctx.lineTo(62, 0);
  ctx.stroke();

  // Inner stepped Art Deco diamond
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 42);
  ctx.lineTo(14, 14);
  ctx.lineTo(42, 14);
  ctx.stroke();

  ctx.fillStyle = '#c99d4a';
  ctx.beginPath();
  ctx.moveTo(26, 18);
  ctx.lineTo(34, 26);
  ctx.lineTo(26, 34);
  ctx.lineTo(18, 26);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawWaxSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  // Ribbon tails
  ctx.fillStyle = '#0f3932';
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 32);
  ctx.lineTo(cx - 46, cy + 92);
  ctx.lineTo(cx - 20, cy + 80);
  ctx.lineTo(cx - 4, cy + 96);
  ctx.lineTo(cx + 2, cy + 40);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 26, cy + 32);
  ctx.lineTo(cx + 46, cy + 92);
  ctx.lineTo(cx + 20, cy + 80);
  ctx.lineTo(cx + 4, cy + 96);
  ctx.lineTo(cx - 2, cy + 40);
  ctx.closePath();
  ctx.fill();

  // Scalloped gold outer rim
  const spikes = 24;
  ctx.fillStyle = '#c99d4a';
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 58 : 52;
    const angle = (Math.PI * i) / spikes;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Emerald inner seal
  const sealGrad = ctx.createRadialGradient(cx - 12, cy - 14, 8, cx, cy, 48);
  sealGrad.addColorStop(0, '#1e5e50');
  sealGrad.addColorStop(1, '#0c2b26');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#f2d99b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fae3a8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VERIFIED', cx, cy - 9);
  ctx.font = '700 18px "Playfair Display", Georgia, serif';
  ctx.fillText('2027', cx, cy + 12);
  ctx.restore();
}

export async function renderCertificateDataUrl(data: CertificateData): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  const W = 1600;
  const H = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas context');

  // Deep emerald outer matte
  ctx.fillStyle = '#0c2026';
  ctx.fillRect(0, 0, W, H);

  // Subtle radial warmth on ivory parchment
  const paperX = 48;
  const paperY = 48;
  const paperW = W - 96;
  const paperH = H - 96;

  const grad = ctx.createRadialGradient(W / 2, H / 2 - 40, 80, W / 2, H / 2, 860);
  grad.addColorStop(0, '#fffdf6');
  grad.addColorStop(0.65, '#f6ebd2');
  grad.addColorStop(1, '#e8d5ad');
  ctx.fillStyle = grad;
  ctx.fillRect(paperX, paperY, paperW, paperH);

  // Decorative outer & inner gold frames
  ctx.strokeStyle = '#c99d4a';
  ctx.lineWidth = 5;
  ctx.strokeRect(paperX + 18, paperY + 18, paperW - 36, paperH - 36);

  ctx.strokeStyle = '#0e242c';
  ctx.lineWidth = 2;
  ctx.strokeRect(paperX + 34, paperY + 34, paperW - 68, paperH - 68);

  // Subtle corner ornaments
  drawCornerOrnament(ctx, paperX + 46, paperY + 46, 1, 1);
  drawCornerOrnament(ctx, paperX + paperW - 46, paperY + 46, -1, 1);
  drawCornerOrnament(ctx, paperX + 46, paperY + paperH - 46, 1, -1);
  drawCornerOrnament(ctx, paperX + paperW - 46, paperY + paperH - 46, -1, -1);

  // Subtle star speckles
  ctx.fillStyle = 'rgba(201, 157, 74, 0.35)';
  const dots = [
    [220, 210, 4], [1380, 210, 4], [190, 840, 3], [1410, 830, 3],
    [320, 165, 2.5], [1280, 165, 2.5], [270, 910, 3], [1330, 910, 3],
  ];
  for (const [dx, dy, dr] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top eyebrow banner
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8a5f1d';
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('✦   CHEERS TO 2027  •  OFFICE NEW YEAR’S GALA   ✦', W / 2, 165);

  // Main title
  ctx.fillStyle = '#0e242c';
  ctx.font = '800 58px "Playfair Display", Georgia, serif';
  ctx.fillText('Certificate of Honor', W / 2, 240);

  // Thin divider with diamond
  ctx.strokeStyle = '#c99d4a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, 290);
  ctx.lineTo(W / 2 - 20, 290);
  ctx.moveTo(W / 2 + 20, 290);
  ctx.lineTo(W / 2 + 260, 290);
  ctx.stroke();

  ctx.fillStyle = '#c99d4a';
  ctx.beginPath();
  ctx.moveTo(W / 2, 281);
  ctx.lineTo(W / 2 + 9, 290);
  ctx.lineTo(W / 2, 299);
  ctx.lineTo(W / 2 - 9, 290);
  ctx.closePath();
  ctx.fill();

  // "proudly presented to"
  ctx.fillStyle = '#6f5a38';
  ctx.font = 'italic 600 26px "Playfair Display", Georgia, serif';
  ctx.fillText('is hereby proudly & slightly sarcastically presented to', W / 2, 342);

  // Recipient avatar + name (auto-scaled if long)
  const fullName = `${data.avatar}  ${data.recipientName}`;
  let nameFontSize = 72;
  ctx.font = `800 ${nameFontSize}px "Playfair Display", Georgia, serif`;
  while (nameFontSize > 42 && ctx.measureText(fullName).width > 1180) {
    nameFontSize -= 4;
    ctx.font = `800 ${nameFontSize}px "Playfair Display", Georgia, serif`;
  }
  ctx.fillStyle = '#122c34';
  ctx.fillText(fullName, W / 2, 430);

  // Gold underline beneath name
  const lineHalf = Math.min(460, Math.max(220, ctx.measureText(fullName).width / 2 + 30));
  ctx.strokeStyle = '#c99d4a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - lineHalf, 482);
  ctx.lineTo(W / 2 + lineHalf, 482);
  ctx.stroke();

  // Meta line (city / rank / score)
  ctx.fillStyle = '#8a5f1d';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(data.metaLine, W / 2, 520);

  // Award ribbon pill
  const ribbonText = `${data.badge}   ${data.awardTitle.toUpperCase()}`;
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const ribbonW = Math.min(1200, Math.max(520, ctx.measureText(ribbonText).width + 92));
  const ribbonH = 66;
  const ribbonX = (W - ribbonW) / 2;
  const ribbonY = 562;

  ctx.fillStyle = '#0e242c';
  ctx.beginPath();
  ctx.roundRect(ribbonX, ribbonY, ribbonW, ribbonH, 33);
  ctx.fill();
  ctx.strokeStyle = '#e7c275';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#fae3a8';
  ctx.fillText(ribbonText, W / 2, ribbonY + ribbonH / 2 + 1);

  // Reason lines
  ctx.fillStyle = '#2c271f';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const reasonLines = wrapText(ctx, data.reason, 1120, 2);
  reasonLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 682 + i * 40);
  });

  // Humorous fine print / roast box
  const roastY = reasonLines.length > 1 ? 772 : 748;
  ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 520, roastY, 1040, 76, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 157, 74, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#5d503a';
  ctx.font = 'italic 600 21px "Playfair Display", Georgia, serif';
  const roastLines = wrapText(ctx, `“${data.roast}”`, 980, 2);
  const roastStart = roastLines.length > 1 ? roastY + 26 : roastY + 39;
  roastLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, roastStart + i * 26);
  });

  // Signatures & Wax Seal
  const sigY = 948;

  // Left signature
  ctx.strokeStyle = '#8a5f1d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(240, sigY);
  ctx.lineTo(540, sigY);
  ctx.stroke();

  ctx.fillStyle = '#0e242c';
  ctx.font = 'italic 700 28px "Playfair Display", Georgia, serif';
  ctx.fillText('Chief Fun Officer', 390, sigY - 26);
  ctx.fillStyle = '#7c5920';
  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`ROOM ${data.roomCode}  •  OFFICIAL HOST`, 390, sigY + 24);

  // Center Wax Seal
  drawWaxSeal(ctx, W / 2, sigY - 12);

  // Right signature
  ctx.beginPath();
  ctx.moveTo(W - 540, sigY);
  ctx.lineTo(W - 240, sigY);
  ctx.stroke();

  ctx.fillStyle = '#0e242c';
  ctx.font = 'italic 700 28px "Playfair Display", Georgia, serif';
  ctx.fillText('Dept. of Vibes', W - 390, sigY - 26);
  ctx.fillStyle = '#7c5920';
  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('DEC 31, 2026  •  NOT LEGAL TENDER', W - 390, sigY + 24);

  return canvas.toDataURL('image/png');
}

export function triggerPngDownload(dataUrl: string, filename: string) {
  const safe = filename.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'certificate';
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${safe}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
