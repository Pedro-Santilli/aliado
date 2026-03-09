<template>
  <div class="pricing-container">
    <div class="pricing-header">
      <h1 class="glow-text">Eleve suas finanças</h1>
      <p>Assuma o controle total do seu dinheiro com a inteligência do Aliado Pro.</p>
    </div>

    <div class="pricing-card main-tier">
      <div class="tier-badge">Acesso Total</div>
      <h2 class="tier-name">Aliado Pro</h2>
      <div class="tier-price">
        <span class="currency">R$</span>
        <span class="amount">29</span>
        <span class="period">/mês</span>
      </div>
      <p class="tier-subtitle">Cancele quando quiser. Sem pegadinhas.</p>

      <ul class="tier-features">
        <li>
          <span class="check">✓</span>
          Inteligência Artificial Ilimitada
        </li>
        <li>
          <span class="check">✓</span>
          Integração com WhatsApp
        </li>
        <li>
          <span class="check">✓</span>
          Relatórios detalhados e gráficos
        </li>
        <li>
          <span class="check">✓</span>
          Gestão de Orçamentos e Metas
        </li>
        <li>
          <span class="check">✓</span>
          Categorização Automática
        </li>
      </ul>

      <button
        @click="subscribe(proPriceId)"
        class="btn btn-primary btn-block btn-lg"
        :disabled="loading"
      >
        {{ loading ? 'Processando...' : 'Assinar Agora' }}
      </button>
      
      <div class="secure-checkout">
        <span class="lock-icon">🔒</span> Pagamento 100% seguro via Stripe
      </div>
    </div>
    
    <div v-if="error" class="error-box">
      {{ error }}
    </div>

    <div class="back-link">
      <router-link to="/login">Voltar para o Login</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import api from '../services/api';

const loading = ref(false);
const error = ref('');

// Replace this with the actual Stripe Price ID for your PRO plan
// In production, you might fetch this from an API or env var
const proPriceId = import.meta.env.VITE_STRIPE_PRO_PRICE_ID || 'price_placeholder';

async function subscribe(priceId: string) {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await api.post('/billing/checkout', { priceId });
    if (data.url) {
      window.location.href = data.url; // Redirect to Stripe Checkout
    }
  } catch (e: any) {
    console.error('Checkout error:', e);
    error.value = e.response?.data?.error || 'Erro ao iniciar o pagamento. Tente novamente.';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.pricing-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background-color: var(--bg-dark);
}

.pricing-header {
  text-align: center;
  margin-bottom: 3rem;
  max-width: 600px;
}

.pricing-header h1 {
  font-size: 3rem;
  margin-bottom: 1rem;
  letter-spacing: -1px;
}

.pricing-header p {
  font-size: 1.25rem;
  color: var(--text-muted);
  font-family: 'Inter', sans-serif;
}

.pricing-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  padding: 3rem;
  width: 100%;
  max-width: 450px;
  position: relative;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.pricing-card.main-tier {
  border-color: var(--brand);
  box-shadow: 0 0 40px rgba(0, 255, 135, 0.1);
}

.tier-badge {
  position: absolute;
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--brand);
  color: #000;
  padding: 4px 16px;
  font-size: 0.85rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.tier-name {
  font-size: 1.5rem;
  color: var(--text-primary);
  margin-bottom: 1rem;
  text-align: center;
}

.tier-price {
  text-align: center;
  margin-bottom: 0.5rem;
  font-family: 'JetBrains Mono', monospace;
}

.tier-price .currency {
  font-size: 1.5rem;
  color: var(--text-muted);
  vertical-align: top;
  margin-top: 0.5rem;
  display: inline-block;
}

.tier-price .amount {
  font-size: 4rem;
  font-weight: 800;
  color: var(--text-primary);
  line-height: 1;
}

.tier-price .period {
  color: var(--text-muted);
  font-size: 1rem;
  font-family: 'Inter', sans-serif;
}

.tier-subtitle {
  text-align: center;
  color: var(--text-muted);
  font-size: 0.9rem;
  margin-bottom: 2.5rem;
}

.tier-features {
  list-style: none;
  padding: 0;
  margin: 0 0 2.5rem 0;
}

.tier-features li {
  display: flex;
  align-items: flex-start;
  margin-bottom: 1rem;
  font-size: 1rem;
  color: var(--text-secondary);
}

.tier-features .check {
  color: var(--brand);
  font-weight: bold;
  margin-right: 12px;
  font-size: 1.1rem;
}

.btn-block {
  width: 100%;
}

.btn-lg {
  padding: 1rem 2rem;
  font-size: 1.1rem;
}

.secure-checkout {
  text-align: center;
  margin-top: 1.5rem;
  font-size: 0.8rem;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.lock-icon {
  font-size: 1rem;
}

.error-box {
  margin-top: 2rem;
  background: rgba(255, 71, 87, 0.1);
  border: 1px solid var(--red);
  color: var(--red);
  padding: 1rem;
  text-align: center;
  max-width: 450px;
  width: 100%;
}

.back-link {
  margin-top: 3rem;
}

.back-link a {
  color: var(--text-muted);
  text-decoration: none;
  font-size: 0.95rem;
  transition: color 0.2s ease;
}

.back-link a:hover {
  color: var(--text-primary);
  text-decoration: underline;
  text-decoration-color: var(--brand);
}

@media (max-width: 768px) {
  .pricing-container {
    padding: 1.5rem;
  }
  
  .pricing-header h1 {
    font-size: 2.2rem;
  }
}
</style>
