// step3-render.js — Шаг 3: 14-кольцевой винил, JPG, печать А4 и запись в Google Таблицу
(function () {
  const GAS_ID = 'AKfycbyeES551Cku6FxNujqWTc3GU7tSFpi8px8Nihmet68_pvIF0OdU7GGJDG15B0Y0DOZQ8Q';
  const GAS_URL = 'https://script.google.com/macros/s/AKfycbyeES551Cku6FxNujqWTc3GU7tSFpi8px8Nihmet68_pvIF0OdU7GGJDG15B0Y0DOZQ8Q/exec';

  const btnDone = document.getElementById('btnDone');
  btnDone.textContent = 'Вперёд →';
  document.getElementById('debugOut').style.display = 'none';

  const p3 = document.createElement('div');
  p3.id = 'page3';
  p3.className = 'hidden';
  p3.innerHTML = `
    <h2>Шаг 3. Дизайн пластинки и сохранение</h2>
    <div class="box">
      <div class="bar" style="flex-wrap:wrap;align-items:center;">
        <input type="number" id="vinylId" value="1" min="1" max="262143" style="width:90px;flex:none;" title="ID в таблице">
        <label style="display:flex;align-items:center;gap:6px;font-size:13px;">Винил: <input type="color" id="vinylColor" value="#17171a" style="padding:2px;height:38px;width:48px;"></label>
        <label style="display:flex;align-items:center;gap:6px;font-size:13px;">Яблоко: <input type="color" id="labelColor" value="#74a878" style="padding:2px;height:38px;width:48px;"></label>
      </div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;margin:14px 0;">
        <canvas id="previewDisc" width="900" height="900" style="width:260px;height:260px;border-radius:10px;border:1px solid #333;"></canvas>
        <img id="previewSleeve" style="width:260px;height:260px;object-fit:cover;border-radius:10px;border:1px solid #333;">
      </div>
      <div class="bar" style="flex-wrap:wrap;margin-bottom:0;">
        <button class="btn-sec" id="btnBack2">← Назад</button>
        <button class="btn-sec" id="btnSaveJpg">Скачать JPG</button>
        <button class="btn-sec" id="btnPrintA4">Печать А4 (PDF)</button>
        <button id="btnSendSheet">В Google Таблицу</button>
      </div>
      <div id="p3Status" style="margin-top:10px;color:#1db954;font-size:13px;"></div>
    </div>`;
  document.body.appendChild(p3);

  function toGray2(v) { return v ^ (v >> 1); }

  function build14Levels(id) {
    const levels = new Array(14).fill(0);
    levels[0] = 3;
    levels[1] = 0;
    levels[13] = 3;

    let temp = id;
    for (let i = 2; i <= 10; i++) {
      levels[i] = toGray2(temp & 3);
      temp >>= 2;
    }

    const crc = ((id * 5) + (id % 13)) & 15;
    levels[11] = toGray2(crc & 3);
    levels[12] = toGray2((crc >> 2) & 3);
    return levels;
  }

  function drawArcText(ctx, text, cx, cy, r, fontSize, bottom) {
    if (!text) return;
    ctx.save();
    ctx.font = `bold ${fontSize}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    const widths = chars.map(ch => ctx.measureText(ch).width + 2.5);
    const totalAngle = widths.reduce((s, w) => s + w / r, 0);
    let angle = bottom ? (Math.PI / 2 + totalAngle / 2) : (-Math.PI / 2 - totalAngle / 2);

    chars.forEach((ch, i) => {
      const charAngle = widths[i] / r;
      const mid = bottom ? (angle - charAngle / 2) : (angle + charAngle / 2);
      ctx.save();
      ctx.translate(cx + Math.cos(mid) * r, cy + Math.sin(mid) * r);
      ctx.rotate(bottom ? mid - Math.PI / 2 : mid + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      angle += bottom ? -charAngle : charAngle;
    });
    ctx.restore();
  }

  function getMeta() {
    const codeNum = parseInt(document.getElementById('vinylId').value, 10) || 1;
    const codeStr = String(codeNum).padStart(3, '0');
    const srcType = document.getElementById('srcType').value;
    const srcPath = document.getElementById('srcPath').value.trim();
    const meta = {
      codeNum, code: codeStr,
      cover: document.getElementById('p2Cover').src,
      artist: document.getElementById('p2Artist').value.trim(),
      track: document.getElementById('p2Track').value.trim(),
      album: document.getElementById('p2Album').value.trim(),
      sourceA: srcType === 'vk' ? 'vk' : `${srcType}:${srcPath}`,
      image: document.getElementById('p2Cover').src,
      jpgFile: `vinyl_${codeStr}.jpg`,
      pdfFile: `vinyl_${codeStr}_a4.pdf`
    };
    if (srcType === 'vk') {
      const m = srcPath.match(/(-?\d+)[_,]\s*(\d+)(?:[_,]\s*['"]?([a-zA-Z0-9]+)['"]?)?/);
      if (m) {
        meta.owner = m[1];
        meta.id = m[2];
        meta.hash = m[3] || '';
      }
    }
    return meta;
  }

  function renderPreview() {
    const meta = getMeta();
    const c = document.getElementById('previewDisc');
    const ctx = c.getContext('2d'), cx = 450, cy = 450;
    const vCol = document.getElementById('vinylColor').value;
    const lCol = document.getElementById('labelColor').value;
    document.getElementById('previewSleeve').src = meta.cover;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 900, 900);

    ctx.beginPath(); ctx.arc(cx, cy, 444, 0, Math.PI * 2);
    ctx.fillStyle = vCol; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, 434, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();

    const levels = build14Levels(meta.codeNum);
    const rOuter = 415;
    const rInner = 185;
    const step = (rOuter - rInner) / 13;
    const widths = [3.2, 5.4, 7.6, 9.8];

    for (let i = 0; i < 14; i++) {
      const r = rOuter - i * step;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = vCol;
      ctx.lineWidth = widths[levels[i]];
      ctx.stroke();
    }

    ctx.beginPath(); ctx.arc(cx, cy, 158, 0, Math.PI * 2);
    ctx.fillStyle = vCol; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, 148, 0, Math.PI * 2);
    ctx.fillStyle = lCol; ctx.fill();

    // Новая раскладка:
    // 1. Сверху крупно — Название песни
    drawArcText(ctx, meta.track.slice(0, 26), cx, cy, 114, 24, false);
    // 2. Снизу крупно на том же радиусе — Название альбома
    drawArcText(ctx, meta.album.slice(0, 26), cx, cy, 114, 24, true);
    // 3. Снизу над альбомом размером поменьше — Исполнитель
    drawArcText(ctx, meta.artist.slice(0, 24), cx, cy, 82, 16, true);

    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = vCol; ctx.stroke();
  }

  btnDone.onclick = () => {
    document.getElementById('page2').classList.add('hidden');
    p3.classList.remove('hidden');
    renderPreview();
  };
  document.getElementById('btnBack2').onclick = () => {
    p3.classList.add('hidden');
    document.getElementById('page2').classList.remove('hidden');
  };
  ['vinylColor', 'labelColor', 'vinylId'].forEach(id => document.getElementById(id).oninput = renderPreview);

  document.getElementById('btnSaveJpg').onclick = () => {
    const meta = getMeta(), a = document.createElement('a');
    a.href = document.getElementById('previewDisc').toDataURL('image/jpeg', 0.92);
    a.download = meta.jpgFile; a.click();
  };

  document.getElementById('btnSendSheet').onclick = async () => {
    const meta = getMeta(), st = document.getElementById('p3Status');
    st.textContent = 'Отправляем в Google Таблицу...';
    await fetch(GAS_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(meta) });
    st.textContent = `Пластинка №${meta.code} (${meta.artist} — ${meta.track}) сохранена в таблицу!`;
  };

  document.getElementById('btnPrintA4').onclick = () => {
    const meta = getMeta(), discImg = document.getElementById('previewDisc').toDataURL('image/png');
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><title>А4 — ${meta.track}</title><style>@page{size:A4 portrait;margin:10mm}body{font-family:sans-serif;margin:0;text-align:center}.discs{display:flex;justify-content:center;gap:14mm;margin-bottom:12mm}.disc{width:82mm;height:82mm;border-radius:50%;border:1px dashed #999}.sleeve{display:inline-flex;border:1px dashed #666;position:relative;margin-top:8mm}.side{width:92mm;height:92mm;box-sizing:border-box}.front img{width:100%;height:100%;object-fit:cover;display:block}.back{border-left:1px dashed #666;padding:8mm;text-align:left;display:flex;flex-direction:column;justify-content:space-between}.flap{position:absolute;left:92mm;width:92mm;height:7mm;border:1px dashed #999;font-size:9px;color:#888}</style></head><body><div class="discs"><div><img class="disc" src="${discImg}"><div style="font-size:10px;color:#666">Сторона А</div></div><div><img class="disc" src="${discImg}"><div style="font-size:10px;color:#666">Сторона Б</div></div></div><div class="sleeve"><div class="side front"><img src="${meta.cover}"></div><div class="side back"><div><b>${meta.artist}</b><h3>${meta.track}</h3><small>${meta.album}</small></div><div style="font-size:11px;color:#555">Paper Music</div></div><div class="flap" style="top:-7mm">клапан склейки</div><div class="flap" style="bottom:-7mm">клапан склейки</div></div><script>window.onload=()=>setTimeout(()=>window.print(),400);<\/script></body></html>`);
    w.document.close();
  };
})();
