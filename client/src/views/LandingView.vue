<template>
  <div class="landing" ref="landingRef">
    <!-- NAV -->
    <nav class="l-nav">
      <div class="l-nav__logo">
        <span class="l-nav__logo-icon">A/</span>
        <span class="l-nav__logo-text">ALIADO</span>
      </div>
      <div class="l-nav__actions">
        <ThemeToggle />
        <router-link to="/login" class="l-nav__link">Entrar</router-link>
        <router-link to="/register" class="l-nav__cta">Começar Agora</router-link>
      </div>
    </nav>

    <!-- HERO -->
    <section class="l-hero bg-shapes bg-shapes--dots">
      <div class="bg-glow bg-glow--tr"></div>
      <div class="bg-glow bg-glow--bl"></div>
      <div class="bg-corner bg-corner--tl"></div>
      <div class="bg-shape bg-shape--diamond" style="top: 15%; right: 8%; opacity: 0.5"></div>
      <div class="bg-ring" style="width: 300px; height: 300px; top: 60%; right: -5%"></div>
      <div class="l-hero__content">
        <p class="l-hero__eyebrow">// CONTROLE FINANCEIRO VIA WHATSAPP</p>
        <h1 class="l-hero__title">
          <span class="l-hero__title-line l-hero__title-line--1" ref="heroLine1">SUA</span>
          <span class="l-hero__title-line l-hero__title-line--2" ref="heroLine2">INTELIGÊNCIA</span>
          <span class="l-hero__title-line l-hero__title-line--3" ref="heroLine3">FINANCEIRA.</span>
        </h1>
        <p class="l-hero__desc">
          Controle gastos, defina limites e gere relatórios conversando
          normalmente por texto ou áudio.<br><span class="l-hero__desc-accent">Sem planilhas chatas.</span>
        </p>
        <div class="l-hero__ctas">
          <router-link to="/register" class="l-hero__btn-primary">
            <span class="l-hero__btn-icon">→</span> Criar Conta
          </router-link>
          <router-link to="/pricing" class="l-hero__btn-secondary">Ver Planos</router-link>
        </div>
      </div>

      <!-- HUD WIDGET -->
      <div class="l-hero__hud" ref="hudWidget">
        <div class="l-hud">
          <div class="l-hud__header">
            <span class="l-hud__label">GASTOS DO MÊS</span>
            <span class="l-hud__live">● LIVE</span>
          </div>
          <div class="l-hud__value">R$ 2.847<span class="l-hud__cents">,90</span></div>
          <div class="l-hud__bar">
            <div class="l-hud__bar-fill" ref="hudBar"></div>
          </div>
          <div class="l-hud__meta">
            <span>71% do limite</span>
            <span class="l-hud__meta-limit">R$ 4.000</span>
          </div>
          <div class="l-hud__categories">
            <div class="l-hud__cat">
              <span class="l-hud__cat-dot l-hud__cat-dot--food"></span>
              <span>Alimentação</span>
              <span class="l-hud__cat-val">R$ 890</span>
            </div>
            <div class="l-hud__cat">
              <span class="l-hud__cat-dot l-hud__cat-dot--transport"></span>
              <span>Transporte</span>
              <span class="l-hud__cat-val">R$ 620</span>
            </div>
            <div class="l-hud__cat">
              <span class="l-hud__cat-dot l-hud__cat-dot--leisure"></span>
              <span>Lazer</span>
              <span class="l-hud__cat-val">R$ 445</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FEATURES -->
    <section class="l-features bg-shapes bg-shapes--lines">
      <div class="l-features__header" ref="featuresHeader">
        <span class="l-features__tag">// FUNCIONALIDADES</span>
        <h2 class="l-features__title">Tudo pelo<br><span class="l-hero__desc-accent">WhatsApp.</span></h2>
      </div>

      <div class="l-features__grid">
        <div class="l-feature" ref="feature0" :style="{ animationDelay: '0ms' }">
          <div class="l-feature__number">01</div>
          <div class="l-feature__body">
            <h3 class="l-feature__title">IA Integrada via Gemini</h3>
            <p class="l-feature__desc">Mande áudio ou texto para o WhatsApp do Aliado e nós categorizamos sua despesa automaticamente com inteligência artificial.</p>
          </div>
          <div class="l-feature__indicator"></div>
        </div>

        <div class="l-feature l-feature--offset" ref="feature1" :style="{ animationDelay: '120ms' }">
          <div class="l-feature__number">02</div>
          <div class="l-feature__body">
            <h3 class="l-feature__title">Dashboards em Tempo Real</h3>
            <p class="l-feature__desc">Acompanhe para onde seu dinheiro está indo em gráficos intuitivos, no modo dark, sem complicação.</p>
          </div>
          <div class="l-feature__indicator"></div>
        </div>

        <div class="l-feature" ref="feature2" :style="{ animationDelay: '240ms' }">
          <div class="l-feature__number">03</div>
          <div class="l-feature__body">
            <h3 class="l-feature__title">Gestão de Limites</h3>
            <p class="l-feature__desc">Defina tetos de gastos por categoria e seremos seu aliado, avisando quando estiver perto de exceder.</p>
          </div>
          <div class="l-feature__indicator"></div>
        </div>
      </div>
    </section>

    <!-- SOCIAL PROOF / STATS -->
    <section class="l-stats" ref="statsSection">
      <div class="l-stats__grid">
        <div class="l-stat">
          <span class="l-stat__value" ref="stat0">0</span>
          <span class="l-stat__label">Gastos rastreados</span>
        </div>
        <div class="l-stat">
          <span class="l-stat__value" ref="stat1">0</span>
          <span class="l-stat__label">Categorias inteligentes</span>
        </div>
        <div class="l-stat">
          <span class="l-stat__value" ref="stat2">0</span>
          <span class="l-stat__label">Relatórios gerados</span>
        </div>
        <div class="l-stat">
          <span class="l-stat__value" ref="stat3">0</span>
          <span class="l-stat__label">Tempo de resposta da IA</span>
        </div>
      </div>
    </section>

    <!-- FINAL CTA -->
    <section class="l-cta" ref="ctaSection">
      <div class="l-cta__content">
        <h2 class="l-cta__title">Pronto para ter um<br><span class="l-hero__desc-accent">aliado financeiro?</span></h2>
        <p class="l-cta__desc">Comece a controlar seus gastos pelo WhatsApp em menos de 2 minutos.</p>
        <router-link to="/register" class="l-hero__btn-primary l-cta__btn">
          <span class="l-hero__btn-icon">→</span> Criar Conta Grátis
        </router-link>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="l-footer">
      <div class="l-footer__inner">
        <span class="l-footer__brand">A/ ALIADO</span>
        <span class="l-footer__copy">&copy; {{ new Date().getFullYear() }} Aliado Software</span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import ThemeToggle from '../components/ui/ThemeToggle.vue'

const landingRef = ref<HTMLElement>()
const hudBar = ref<HTMLElement>()
const statsSection = ref<HTMLElement>()
const stat0 = ref<HTMLElement>()
const stat1 = ref<HTMLElement>()
const stat2 = ref<HTMLElement>()
const stat3 = ref<HTMLElement>()

const featuresHeader = ref<HTMLElement>()
const feature0 = ref<HTMLElement>()
const feature1 = ref<HTMLElement>()
const feature2 = ref<HTMLElement>()
const ctaSection = ref<HTMLElement>()

let observer: IntersectionObserver | null = null

function animateCounter(el: HTMLElement, target: number, suffix: string = '', prefix: string = '', duration: number = 2000) {
  const start = performance.now()
  const step = (now: number) => {
    const progress = Math.min((now - start) / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    const current = Math.floor(eased * target)
    el.textContent = prefix + current.toLocaleString('pt-BR') + suffix
    if (progress < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

onMounted(() => {
  // HUD bar animation
  setTimeout(() => {
    if (hudBar.value) {
      hudBar.value.style.width = '71%'
    }
  }, 600)

  // IntersectionObserver for scroll reveals
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')

          // Animate counters when stats section appears
          if (entry.target === statsSection.value) {
            if (stat0.value) animateCounter(stat0.value, 12847, '+')
            if (stat1.value) animateCounter(stat1.value, 34, '+')
            if (stat2.value) animateCounter(stat2.value, 1580, '+')
            if (stat3.value) animateCounter(stat3.value, 3, 's', '<')
          }

          observer?.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.15 }
  )

  const observables = [featuresHeader, feature0, feature1, feature2, statsSection, ctaSection]
  observables.forEach((elRef) => {
    if (elRef.value) observer?.observe(elRef.value)
  })
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<style scoped>
/* =====================================================
   LANDING — TYPOGRAPHIC BRUTALISM + COMMAND CENTER
   ===================================================== */

.landing {
  min-height: 100vh;
  background: var(--surface-base);
  overflow-x: hidden;
}

/* ===== NAV ===== */
.l-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem 3rem;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  background: rgba(10, 10, 15, 0.9);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 50;
}

.l-nav__logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.l-nav__logo-icon {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 900;
  font-size: 1.25rem;
  color: var(--brand);
  letter-spacing: -0.05em;
}

.l-nav__logo-text {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 800;
  font-size: 1rem;
  letter-spacing: 0.08em;
  color: #f0f0f5;
}

.l-nav__actions {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.l-nav__link {
  color: #888899;
  font-weight: 600;
  font-size: 0.875rem;
  transition: color var(--speed-fast) var(--ease-out);
}

.l-nav__link:hover {
  color: #f0f0f5;
}

.l-nav__cta {
  background: var(--brand);
  color: var(--text-inverse);
  padding: 0.6rem 1.5rem;
  font-weight: 700;
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  transition: all var(--speed-fast) var(--ease-spring);
}

.l-nav__cta:hover {
  background: var(--brand-dim);
  transform: translateY(-2px);
  box-shadow: 0 0 24px var(--brand-glow-strong);
}

/* ===== HERO ===== */
.l-hero {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 3rem;
  align-items: center;
  padding: 6rem 3rem 5rem;
  max-width: 1280px;
  margin: 0 auto;
  min-height: 80vh;
}

.l-hero__eyebrow {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--brand);
  margin-bottom: 2rem;
  opacity: 0;
  animation: slideUp 0.6s var(--ease-out) 0.1s forwards;
}

.l-hero__title {
  display: flex;
  flex-direction: column;
  margin-bottom: 2rem;
}

.l-hero__title-line {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 900;
  color: var(--text-primary);
  letter-spacing: -0.04em;
  line-height: 1.05;
  opacity: 0;
  transform: translateY(40px);
  animation: slideUp 0.7s var(--ease-out) forwards;
}

.l-hero__title-line--1 {
  font-size: 5rem;
  animation-delay: 0.2s;
}

.l-hero__title-line--2 {
  font-size: 5rem;
  animation-delay: 0.35s;
  color: var(--brand);
  text-shadow: 0 0 30px var(--brand-glow-strong), 0 0 60px var(--brand-glow);
}

.l-hero__title-line--3 {
  font-size: 5rem;
  animation-delay: 0.5s;
}

.l-hero__desc {
  font-size: 1.125rem;
  color: var(--text-secondary);
  line-height: 1.7;
  max-width: 520px;
  margin-bottom: 2.5rem;
  opacity: 0;
  animation: slideUp 0.6s var(--ease-out) 0.65s forwards;
}

.l-hero__desc-accent {
  color: var(--brand);
  font-weight: 700;
  text-shadow: 0 0 20px var(--brand-glow);
}

.l-hero__ctas {
  display: flex;
  gap: 1rem;
  opacity: 0;
  animation: slideUp 0.6s var(--ease-out) 0.8s forwards;
}

.l-hero__btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--brand);
  color: var(--text-inverse);
  padding: 1rem 2rem;
  font-weight: 800;
  font-size: 0.9375rem;
  letter-spacing: 0.01em;
  transition: all var(--speed-fast) var(--ease-spring);
  box-shadow: 0 0 20px var(--brand-glow), 0 0 40px var(--brand-glow);
  position: relative;
  overflow: hidden;
}

.l-hero__btn-primary::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.15), transparent);
  transform: translateX(-100%);
  transition: transform 0.5s var(--ease-out);
}

.l-hero__btn-primary:hover::after {
  transform: translateX(100%);
}

.l-hero__btn-primary:hover {
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 0 32px var(--brand-glow-strong), 0 8px 24px rgba(0, 0, 0, 0.4);
}

.l-hero__btn-icon {
  font-size: 1.2rem;
  transition: transform var(--speed-fast) var(--ease-spring);
}

.l-hero__btn-primary:hover .l-hero__btn-icon {
  transform: translateX(4px);
}

.l-hero__btn-secondary {
  display: inline-flex;
  align-items: center;
  padding: 1rem 2rem;
  color: var(--text-primary);
  font-weight: 600;
  font-size: 0.9375rem;
  border: 1px solid var(--border);
  transition: all var(--speed-fast) var(--ease-spring);
}

.l-hero__btn-secondary:hover {
  border-color: var(--text-tertiary);
  background: var(--surface-2);
  transform: translateY(-3px);
}

/* ===== HUD WIDGET ===== */
.l-hero__hud {
  opacity: 0;
  animation: slideUp 0.8s var(--ease-out) 0.9s forwards;
}

.l-hud {
  background: var(--surface-2);
  border: 1px solid var(--border);
  padding: 1.75rem;
  position: relative;
  overflow: hidden;
  box-shadow: 0 0 30px var(--brand-glow), 0 4px 20px rgba(0, 0, 0, 0.3);
  transition: box-shadow var(--speed-base) var(--ease-out);
}

.l-hud:hover {
  box-shadow: 0 0 50px var(--brand-glow-strong), 0 0 80px var(--brand-glow), 0 8px 32px rgba(0, 0, 0, 0.4);
}

.l-hud::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 3px;
  height: 100%;
  background: var(--brand);
}

.l-hud::after {
  content: '';
  position: absolute;
  bottom: -40%;
  right: -20%;
  width: 200px;
  height: 200px;
  background: radial-gradient(circle, var(--brand-glow) 0%, transparent 70%);
  pointer-events: none;
}

.l-hud__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.l-hud__label {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--text-tertiary);
  text-transform: uppercase;
}

.l-hud__live {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--brand);
  animation: blink 2s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.l-hud__value {
  font-family: 'JetBrains Mono', monospace;
  font-size: 2.25rem;
  font-weight: 900;
  color: var(--text-primary);
  letter-spacing: -0.03em;
  margin-bottom: 1rem;
}

.l-hud__cents {
  font-size: 1.25rem;
  color: var(--text-tertiary);
}

.l-hud__bar {
  height: 6px;
  background: var(--surface-4);
  margin-bottom: 0.75rem;
  overflow: hidden;
}

.l-hud__bar-fill {
  height: 100%;
  width: 0;
  background: linear-gradient(90deg, var(--brand), var(--brand-dim));
  transition: width 1.5s var(--ease-out);
  position: relative;
}

.l-hud__bar-fill::after {
  content: '';
  position: absolute;
  right: 0;
  top: -2px;
  width: 10px;
  height: 10px;
  background: var(--brand);
  box-shadow: 0 0 12px var(--brand-glow-strong);
}

.l-hud__meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: var(--text-tertiary);
  font-family: 'JetBrains Mono', monospace;
  margin-bottom: 1.5rem;
}

.l-hud__meta-limit {
  color: var(--text-secondary);
}

.l-hud__categories {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  border-top: 1px solid var(--border);
  padding-top: 1rem;
}

.l-hud__cat {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.l-hud__cat-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
}

.l-hud__cat-dot--food { background: var(--brand); }
.l-hud__cat-dot--transport { background: var(--orange); }
.l-hud__cat-dot--leisure { background: var(--blue); }

.l-hud__cat-val {
  margin-left: auto;
  font-family: 'JetBrains Mono', monospace;
  font-weight: 700;
  color: var(--text-primary);
}

/* ===== FEATURES ===== */
.l-features {
  padding: 6rem 3rem;
  max-width: 1280px;
  margin: 0 auto;
  border-top: 1px solid var(--border);
}

.l-features__header {
  margin-bottom: 4rem;
  opacity: 0;
  transform: translateY(30px);
  transition: all 0.7s var(--ease-out);
}

.l-features__header.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.l-features__tag {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--brand);
  display: block;
  margin-bottom: 1rem;
}

.l-features__title {
  font-family: 'JetBrains Mono', monospace;
  font-size: 3rem;
  font-weight: 900;
  color: var(--text-primary);
  letter-spacing: -0.03em;
  line-height: 1.15;
}

.l-features__grid {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.l-feature {
  display: grid;
  grid-template-columns: 80px 1fr 4px;
  gap: 0;
  background: var(--surface-2);
  border: 1px solid var(--border);
  padding: 2.25rem 2.5rem;
  transition: all var(--speed-base) var(--ease-out);
  opacity: 0;
  transform: translateY(30px);
  position: relative;
  overflow: hidden;
}

.l-feature.is-visible {
  opacity: 1;
  transform: translateY(0);
  transition: all 0.7s var(--ease-out);
}

.l-feature--offset {
  margin-left: 6rem;
}

.l-feature:hover {
  border-color: var(--brand);
  transform: translateX(8px);
  box-shadow: 0 0 30px var(--brand-glow), 0 0 60px var(--brand-glow), var(--shadow-lg);
}

.l-feature:hover .l-feature__indicator {
  background: var(--brand);
  box-shadow: 0 0 20px var(--brand-glow-strong), 0 0 40px var(--brand-glow);
}

.l-feature:hover .l-feature__number {
  color: var(--brand);
}

.l-feature__number {
  font-family: 'JetBrains Mono', monospace;
  font-size: 2rem;
  font-weight: 900;
  color: var(--surface-4);
  transition: color var(--speed-base) var(--ease-out);
  align-self: start;
}

.l-feature__body {
  padding-right: 2rem;
}

.l-feature__title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
  letter-spacing: -0.01em;
}

.l-feature__desc {
  font-size: 0.9375rem;
  color: var(--text-secondary);
  line-height: 1.65;
}

.l-feature__indicator {
  width: 4px;
  align-self: stretch;
  background: var(--surface-4);
  transition: all var(--speed-base) var(--ease-out);
}

/* ===== STATS ===== */
.l-stats {
  padding: 5rem 3rem;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  background: var(--surface-1);
  opacity: 0;
  transform: translateY(30px);
  transition: all 0.7s var(--ease-out);
}

.l-stats.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.l-stats__grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 2rem;
  max-width: 1280px;
  margin: 0 auto;
}

.l-stat {
  text-align: center;
  padding: 1.5rem;
}

.l-stat__value {
  display: block;
  font-family: 'JetBrains Mono', monospace;
  font-size: 2.75rem;
  font-weight: 900;
  color: var(--brand);
  letter-spacing: -0.03em;
  margin-bottom: 0.5rem;
  text-shadow: 0 0 20px var(--brand-glow-strong), 0 0 40px var(--brand-glow);
}

.l-stat__label {
  font-size: 0.8125rem;
  color: var(--text-tertiary);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.6875rem;
}

/* ===== CTA FINAL ===== */
.l-cta {
  padding: 6rem 3rem;
  max-width: 1280px;
  margin: 0 auto;
  text-align: center;
  opacity: 0;
  transform: translateY(30px);
  transition: all 0.7s var(--ease-out);
}

.l-cta.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.l-cta__title {
  font-family: 'JetBrains Mono', monospace;
  font-size: 2.75rem;
  font-weight: 900;
  color: var(--text-primary);
  letter-spacing: -0.03em;
  line-height: 1.2;
  margin-bottom: 1.25rem;
}

.l-cta__desc {
  font-size: 1.125rem;
  color: var(--text-secondary);
  margin-bottom: 2.5rem;
  line-height: 1.6;
}

.l-cta__btn {
  font-size: 1rem;
  padding: 1.25rem 2.5rem;
  box-shadow: 0 0 30px var(--brand-glow), 0 0 60px var(--brand-glow);
}

.l-cta__btn:hover {
  box-shadow: 0 0 50px var(--brand-glow-strong), 0 0 80px var(--brand-glow), 0 0 120px var(--brand-glow);
}

/* ===== FOOTER ===== */
.l-footer {
  border-top: 1px solid var(--border);
  padding: 2rem 3rem;
}

.l-footer__inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 1280px;
  margin: 0 auto;
}

.l-footer__brand {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 800;
  font-size: 0.8125rem;
  color: var(--text-tertiary);
  letter-spacing: 0.06em;
}

.l-footer__copy {
  font-size: 0.8125rem;
  color: var(--text-tertiary);
}

/* ===== ANIMATIONS ===== */
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ===== RESPONSIVE ===== */
@media (max-width: 1024px) {
  .l-hero {
    grid-template-columns: 1fr;
    min-height: auto;
    padding: 4rem 2rem 3rem;
    gap: 3rem;
  }

  .l-hero__title-line--1,
  .l-hero__title-line--2,
  .l-hero__title-line--3 {
    font-size: 3.5rem;
  }

  .l-feature--offset {
    margin-left: 0;
  }

  .l-stats__grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .l-nav {
    padding: 1rem 1.5rem;
  }

  .l-hero {
    padding: 3rem 1.5rem 2rem;
  }

  .l-hero__title-line--1,
  .l-hero__title-line--2,
  .l-hero__title-line--3 {
    font-size: 2.25rem;
  }

  .l-hero__ctas {
    flex-direction: column;
  }

  .l-hero__btn-primary,
  .l-hero__btn-secondary {
    width: 100%;
    justify-content: center;
  }

  .l-features {
    padding: 3rem 1.5rem;
  }

  .l-features__title {
    font-size: 2rem;
  }

  .l-feature {
    grid-template-columns: 50px 1fr 4px;
    padding: 1.5rem;
  }

  .l-feature__number {
    font-size: 1.5rem;
  }

  .l-stats {
    padding: 3rem 1.5rem;
  }

  .l-stats__grid {
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }

  .l-stat__value {
    font-size: 2rem;
  }

  .l-cta {
    padding: 4rem 1.5rem;
  }

  .l-cta__title {
    font-size: 1.75rem;
  }

  .l-footer {
    padding: 1.5rem;
  }

  .l-footer__inner {
    flex-direction: column;
    gap: 0.5rem;
    text-align: center;
  }
}

/* ===== REDUCED MOTION ===== */
@media (prefers-reduced-motion: reduce) {
  .l-hero__title-line,
  .l-hero__eyebrow,
  .l-hero__desc,
  .l-hero__ctas,
  .l-hero__hud {
    opacity: 1;
    transform: none;
    animation: none;
  }

  .l-feature,
  .l-features__header,
  .l-stats,
  .l-cta {
    opacity: 1;
    transform: none;
    transition: none;
  }

  .l-hud__bar-fill {
    transition: none;
    width: 71%;
  }

  .l-hud__live {
    animation: none;
  }
}
</style>
