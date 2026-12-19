const drawCanvas = document.getElementById('drawCanvas');
const ctx = drawCanvas.getContext('2d');
const previewCanvas = document.getElementById('previewCanvas');
const pctx = previewCanvas.getContext('2d');
const modelStatus = document.getElementById('modelStatus');
const backendInfo = document.getElementById('backendInfo');
const topDigit = document.getElementById('topDigit');
const topConf = document.getElementById('topConf');
const probBars = document.getElementById('probBars');
const realtimeToggle = document.getElementById('realtimeToggle');

let model = null;
let drawing = false;
let lastX = 0, lastY = 0;

function renderBars(probs = Array(10).fill(0), bestIdx = -1) {
  probBars.innerHTML = probs.map((p, i) => {
    const pct = (p * 100).toFixed(1);
    const cls = i === bestIdx ? 'bar-fill top' : 'bar-fill';
    return `
      <div class="bar-row">
        <strong>${i}</strong>
        <div class="bar-track"><div class="${cls}" style="width:${pct}%"></div></div>
        <span style="text-align:right;color:var(--muted);">${pct}%</span>
      </div>`;
  }).join('');
}

function resetCanvas() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
  pctx.fillStyle = '#000';
  pctx.fillRect(0, 0, 28, 28);
  topDigit.textContent = '—';
  topConf.textContent = 'Намалюйте цифру або завантажте зображення';
  renderBars();
}

function getPos(e) {
  const rect = drawCanvas.getBoundingClientRect();
  const scaleX = drawCanvas.width / rect.width;
  const scaleY = drawCanvas.height / rect.height;
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return [(clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY];
}

function startDraw(e) {
  e.preventDefault();
  drawing = true;
  [lastX, lastY] = getPos(e);
}

function moveDraw(e) {
  if (!drawing) return;
  e.preventDefault();
  const [x, y] = getPos(e);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(x, y);
  ctx.stroke();
  [lastX, lastY] = [x, y];
  if (realtimeToggle.checked) runPrediction();
}

function endDraw() {
  if (drawing && realtimeToggle.checked) runPrediction();
  drawing = false;
}

drawCanvas.addEventListener('mousedown', startDraw);
drawCanvas.addEventListener('mousemove', moveDraw);
window.addEventListener('mouseup', endDraw);
drawCanvas.addEventListener('touchstart', startDraw, { passive: false });
drawCanvas.addEventListener('touchmove', moveDraw, { passive: false });
window.addEventListener('touchend', endDraw);
document.getElementById('clearBtn').addEventListener('click', resetCanvas);
document.getElementById('predictBtn').addEventListener('click', runPrediction);

// Завантаження зображення цифри
document.getElementById('imageUpload').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
    const scale = Math.min(drawCanvas.width / img.width, drawCanvas.height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (drawCanvas.width - dw) / 2, (drawCanvas.height - dh) / 2, dw, dh);
    runPrediction();
  };
  img.src = URL.createObjectURL(file);
});

function preprocessTo28x28() {
  const imgData = ctx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
  const data = imgData.data;
  let minX = drawCanvas.width, minY = drawCanvas.height, maxX = -1, maxY = -1;
  for (let y = 0; y < drawCanvas.height; y++) {
    for (let x = 0; x < drawCanvas.width; x++) {
      const idx = (y * drawCanvas.width + x) * 4;
      if (data[idx] > 20 || data[idx + 1] > 20 || data[idx + 2] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  pctx.fillStyle = '#000';
  pctx.fillRect(0, 0, 28, 28);
  if (maxX === -1) return null;

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const scale = 20 / Math.max(bw, bh);
  const dw = bw * scale;
  const dh = bh * scale;
  pctx.drawImage(drawCanvas, minX, minY, bw, bh, (28 - dw) / 2, (28 - dh) / 2, dw, dh);
  return pctx.getImageData(0, 0, 28, 28);
}

function runPrediction() {
  const scaled = preprocessTo28x28();
  if (!scaled) {
    topDigit.textContent = '—';
    topConf.textContent = 'Полотно порожнє — намалюйте цифру';
    renderBars();
    return;
  }
  if (!model) {
    topDigit.textContent = '?';
    topConf.textContent = 'Препроцесинг 28×28 готовий. Додайте model.json + .bin.';
    return;
  }
  const probs = tf.tidy(() => {
    const input = tf.browser.fromPixels(scaled, 1).toFloat().div(255.0).expandDims(0);
    return Array.from(model.predict(input).dataSync());
  });
  const bestIdx = probs.indexOf(Math.max(...probs));
  topDigit.textContent = bestIdx;
  topConf.textContent = `Впевненість: ${(probs[bestIdx] * 100).toFixed(2)}%`;
  renderBars(probs, bestIdx);
}

document.getElementById('modelFiles').addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []);
  const jsonFile = files.find(f => f.name.endsWith('.json'));
  const weightFiles = files.filter(f => f.name.endsWith('.bin'));
  if (!jsonFile || !weightFiles.length) {
    modelStatus.className = 'model-status';
    modelStatus.textContent = 'Оберіть разом model.json і всі shard-файли (*.bin).';
    return;
  }
  try {
    model = await tf.loadLayersModel(tf.io.browserFiles([jsonFile, ...weightFiles]));
    modelStatus.className = 'model-status ready';
    modelStatus.textContent = 'Модель успішно завантажено!';
  } catch (err) {
    modelStatus.className = 'model-status';
    modelStatus.textContent = 'Помилка: ' + err.message;
  }
});

(async () => {
  resetCanvas();
  if (typeof tf === 'undefined') {
    modelStatus.textContent = 'TensorFlow.js CDN недоступний.';
    return;
  }
  try {
    await tf.setBackend('webgl');
    await tf.ready();
  } catch (_) {}
  backendInfo.textContent = 'Backend: ' + tf.getBackend();
  try {
    model = await tf.loadLayersModel('./model/model.json');
    modelStatus.className = 'model-status ready';
    modelStatus.textContent = 'Модель автоматично завантажено з ./model/model.json';
  } catch (_) {
    modelStatus.textContent = 'Помістіть model.json і .bin у web/model/ або оберіть їх вручну вище.';
  }
})();
