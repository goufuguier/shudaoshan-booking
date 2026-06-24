// ─── 页面切换 ───
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  document.getElementById(id).style.display = 'block';
  window.scrollTo(0, 0);
}

// ─── 提交预约 ───
async function submitBooking(e) {
  e.preventDefault();
  const form = document.getElementById('bookingForm');
  const btn = document.getElementById('submitBtn');
  const data = Object.fromEntries(new FormData(form));

  btn.classList.add('btn-loading');
  btn.disabled = true;

  try {
    const res = await fetch('/api/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();

    if (result.ok) {
      const b = result.booking;
      document.getElementById('secretWord').textContent = b.secret;
      document.getElementById('resultSeat').textContent = b.seat;
      document.getElementById('resultTime').textContent = b.time;
      document.getElementById('resultPeople').textContent = b.people + '位';
      document.getElementById('resultId').textContent = '#' + b.id;
      showPage('page-result');
      form.reset();
    } else {
      alert(result.msg || '预约失败，请重试');
    }
  } catch (err) {
    alert('网络异常，请检查后重试');
  } finally {
    btn.classList.remove('btn-loading');
    btn.disabled = false;
  }
}

// ─── 查询预约 ───
async function checkBooking(e) {
  e.preventDefault();
  const phone = document.querySelector('#checkForm input[name="phone"]').value;
  const resultDiv = document.getElementById('checkResult');
  const btn = document.querySelector('#checkForm .btn-primary');

  btn.classList.add('btn-loading');
  btn.disabled = true;

  try {
    const res = await fetch('/api/check?phone=' + encodeURIComponent(phone));
    const data = await res.json();

    if (data.ok && data.bookings && data.bookings.length > 0) {
      resultDiv.innerHTML = data.bookings.slice(0, 5).map(b => `
        <div class="check-card">
          <div class="secret-word">${b.secret}</div>
          <div class="detail-row">
            <span class="detail-label">入座</span>
            <span class="detail-value">${b.seat}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">时间</span>
            <span class="detail-value">${b.time}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">人数</span>
            <span class="detail-value">${b.people}位</span>
          </div>
          <div style="margin-top:10px">
            <span class="check-status ${b.status}">${b.status === 'confirmed' ? '已确认 ✓' : '已取消 ✗'}</span>
          </div>
        </div>
      `).join('');
    } else {
      resultDiv.innerHTML = '<div class="not-found">没有找到该手机号的预约记录</div>';
    }
    resultDiv.style.display = 'block';
  } catch (err) {
    alert('网络异常，请重试');
  } finally {
    btn.classList.remove('btn-loading');
    btn.disabled = false;
  }
}

// ─── 粒子动画 ───
(function initParticles() {
  const canvas = document.getElementById('particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = -10;
      this.size = Math.random() * 3 + 1;
      this.speedY = Math.random() * 0.3 + 0.1;
      this.speedX = (Math.random() - 0.5) * 0.2;
      this.opacity = Math.random() * 0.4 + 0.1;
      this.color = Math.random() > 0.5 ? '#d4a853' : '#f5d68a';
    }
    update() {
      this.y += this.speedY;
      this.x += this.speedX;
      if (this.y > canvas.height + 10) this.reset();
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.globalAlpha = this.opacity;
      ctx.fill();
    }
  }

  for (let i = 0; i < 40; i++) {
    const p = new Particle();
    p.y = Math.random() * canvas.height;
    particles.push(p);
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    ctx.globalAlpha = 1;
    requestAnimationFrame(animate);
  }
  animate();
})();
