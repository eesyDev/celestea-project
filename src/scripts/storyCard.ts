// Вертикальная карточка 1080×1920 для сторис
export interface StoryCard {
  top: string; title: string; nick: string; text: string; footer: string; fileName: string;
  image?: string; symbol?: string;
  /** Высокая картинка (карта Таро) вместо круга */
  tall?: boolean;
  /** Вертикальный список вместо круга: подпись и отметка */
  list?: { text: string; mark: 'yes' | 'no' | 'now' | 'next' }[];
}

const SERIF = '"Cormorant Garamond", Georgia, serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = w; } else line = next;
  }
  return [...lines, line];
}

async function draw(card: StoryCard): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`600 100px ${SERIF}`, 'Год 1'),
    document.fonts.load(`500 58px ${SERIF}`, 'Год 1'),
    document.fonts.load('400 40px Inter', 'Год 1'),
  ]);
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const x = c.getContext('2d')!;
  x.fillStyle = '#EEEBE6'; x.fillRect(0, 0, 1080, 1920);
  x.strokeStyle = '#B4975D'; x.lineWidth = 3; x.strokeRect(60, 60, 960, 1800);
  if (card.list) {
    const gap = Math.min(92, 720 / card.list.length), top = 600 - (gap * (card.list.length - 1)) / 2;
    x.beginPath(); x.moveTo(250, top); x.lineTo(250, top + gap * (card.list.length - 1)); x.stroke();
    x.textAlign = 'left'; x.font = `600 60px ${SERIF}`;
    card.list.forEach((r, n) => {
      const y = top + n * gap;
      x.beginPath(); x.arc(250, y, r.mark === 'now' ? 21 : 14, 0, Math.PI * 2);
      x.fillStyle = r.mark === 'now' ? '#EC4400' : r.mark === 'yes' ? '#B4975D' : '#EEEBE6'; x.fill(); x.stroke();
      x.fillStyle = r.mark === 'next' ? '#8A8478' : '#21212C'; x.fillText(r.text, 310, y + 18, 640);
    });
  } else if (!card.tall) {
    x.beginPath(); x.arc(540, 600, 300, 0, Math.PI * 2); x.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      x.beginPath(); x.moveTo(540 + 300 * Math.cos(a), 600 + 300 * Math.sin(a)); x.lineTo(540 + 330 * Math.cos(a), 600 + 330 * Math.sin(a)); x.stroke();
    }
  }
  x.textAlign = 'center';
  x.fillStyle = '#21212C';
  if (card.image) {
    const img = new Image();
    img.src = card.image;
    await img.decode();
    const size = card.tall ? 720 : 380;
    const k = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    x.drawImage(img, 540 - (img.naturalWidth * k) / 2, 600 - (img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  } else if (card.symbol) {
    // у Cormorant старостильные цифры: 11 читается как II
    x.font = '400 380px "Times New Roman", "Noto Serif", serif';
    // Длинный символ (например, 82%) вписываем в круг
    const wide = x.measureText(card.symbol).width;
    if (wide > 470) x.font = `400 ${Math.floor((380 * 470) / wide)}px "Times New Roman", "Noto Serif", serif`;
    const m = x.measureText(card.symbol);
    x.fillText(card.symbol, 540, 600 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  x.fillStyle = '#B4975D'; x.font = `600 60px ${SERIF}`; x.fillText(card.top, 540, 190);
  x.fillStyle = '#21212C'; x.font = `600 116px ${SERIF}`;
  // Длинный заголовок уменьшаем, а не сжимаем по ширине
  const titleWidth = x.measureText(card.title).width;
  if (titleWidth > 860) x.font = `600 ${Math.floor((116 * 860) / titleWidth)}px ${SERIF}`;
  x.fillText(card.title, 540, 1090, 880);
  x.fillStyle = '#EC4400'; x.font = '400 40px Inter, sans-serif'; x.fillText(card.nick.toUpperCase(), 540, 1170, 880);
  x.fillStyle = '#21212C'; x.font = `500 58px ${SERIF}`;
  wrap(x, card.text, 800).forEach((l, n) => x.fillText(l, 540, 1310 + n * 74));
  x.fillStyle = '#B4975D'; x.font = '400 38px Inter, sans-serif'; x.fillText(card.footer, 540, 1780, 880);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('canvas'))), 'image/png'));
}

/** На телефоне открывает «Поделиться», на компьютере скачивает файл */
export async function shareCard(card: StoryCard) {
  const blob = await draw(card);
  const file = new File([blob], card.fileName, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = card.fileName; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Кнопка карточки со статусом ошибки */
export function cardButton(card: StoryCard): HTMLElement[] {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn btn--primary'; btn.textContent = 'Карточка для сторис';
  const status = document.createElement('p');
  status.className = 'calc-card__status'; status.setAttribute('role', 'status');
  btn.addEventListener('click', async () => {
    btn.disabled = true; status.textContent = '';
    try { await shareCard(card); } catch (e) { if ((e as Error).name !== 'AbortError') status.textContent = 'Не получилось создать карточку. Попробуйте ещё раз.'; }
    btn.disabled = false;
  });
  return [btn, status];
}
