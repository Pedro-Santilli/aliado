<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Categorias</h2>
        <p class="page-subtitle">Gerencie suas categorias de receitas e despesas</p>
      </div>
      <button class="btn btn-primary" @click="showModal = true">+ Nova Categoria</button>
    </div>

    <div v-if="loading" class="loading"><div class="spinner"></div></div>

    <template v-else>
      <div style="margin-bottom: var(--sp-2)">
        <div class="stat-label" style="padding: 0 0 var(--sp-3) 0">DESPESAS</div>
      </div>
      <div class="category-grid" style="margin-bottom: var(--sp-8)">
        <div v-for="cat in expenses" :key="cat.id" class="category-card">
          <div class="category-icon" :style="{ background: cat.color + '20' }">{{ cat.icon }}</div>
          <div>
            <div class="category-name">{{ cat.name }}</div>
            <div class="category-meta">{{ cat.isDefault ? 'PADRÃO' : 'CUSTOM' }}</div>
          </div>
          <div class="category-actions">
            <button class="btn btn-sm btn-secondary" @click="editCategory(cat)">Editar</button>
            <button v-if="!cat.isDefault" class="btn btn-sm btn-danger" @click="deleteCategory(cat.id)">Excluir</button>
          </div>
        </div>
      </div>

      <div style="margin-bottom: var(--sp-2)">
        <div class="stat-label" style="padding: 0 0 var(--sp-3) 0">RECEITAS</div>
      </div>
      <div class="category-grid">
        <div v-for="cat in incomes" :key="cat.id" class="category-card">
          <div class="category-icon" :style="{ background: cat.color + '20' }">{{ cat.icon }}</div>
          <div>
            <div class="category-name">{{ cat.name }}</div>
            <div class="category-meta">{{ cat.isDefault ? 'PADRÃO' : 'CUSTOM' }}</div>
          </div>
          <div class="category-actions">
            <button class="btn btn-sm btn-secondary" @click="editCategory(cat)">Editar</button>
            <button v-if="!cat.isDefault" class="btn btn-sm btn-danger" @click="deleteCategory(cat.id)">Excluir</button>
          </div>
        </div>
      </div>
    </template>

    <!-- Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">{{ editingId ? 'Editar Categoria' : 'Nova Categoria' }}</h3>
          <button class="modal-close" @click="closeModal">X</button>
        </div>
        <form @submit.prevent="saveCategory">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nome</label>
              <input v-model="form.name" class="form-input" placeholder="Nome da categoria" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ícone (texto)</label>
                <input v-model="form.icon" class="form-input" placeholder="Ex: CASA" />
              </div>
              <div class="form-group">
                <label class="form-label">Cor</label>
                <input v-model="form.color" type="color" class="form-input" style="height: 42px" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Tipo</label>
              <select v-model="form.type" class="form-select">
                <option value="EXPENSE">Despesa</option>
                <option value="INCOME">Receita</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancelar</button>
            <button type="submit" class="btn btn-primary">{{ editingId ? 'Salvar' : 'Criar' }}</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import AppLayout from '../components/layout/AppLayout.vue';
import api from '../services/api';
import { useNotificationStore } from '../stores/notification';

const notification = useNotificationStore();
const loading = ref(true);
const categories = ref<any[]>([]);
const showModal = ref(false);
const editingId = ref<string | null>(null);
const form = ref({ name: '', icon: '', color: '#00FF87', type: 'EXPENSE' });

const expenses = computed(() => categories.value.filter((c) => c.type === 'EXPENSE'));
const incomes = computed(() => categories.value.filter((c) => c.type === 'INCOME'));

async function loadCategories() {
  const { data } = await api.get('/categories');
  categories.value = data.data;
  loading.value = false;
}

function editCategory(cat: any) {
  editingId.value = cat.id;
  form.value = { name: cat.name, icon: cat.icon, color: cat.color, type: cat.type };
  showModal.value = true;
}

function closeModal() {
  showModal.value = false;
  editingId.value = null;
  form.value = { name: '', icon: '', color: '#00FF87', type: 'EXPENSE' };
}

async function saveCategory() {
  try {
    if (editingId.value) {
      await api.put(`/categories/${editingId.value}`, form.value);
      notification.success('Categoria atualizada');
    } else {
      await api.post('/categories', form.value);
      notification.success('Categoria criada');
    }
    closeModal();
    await loadCategories();
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}

async function deleteCategory(id: string) {
  if (!confirm('Tem certeza que deseja deletar esta categoria?')) return;
  try {
    await api.delete(`/categories/${id}`);
    notification.success('Categoria deletada');
    await loadCategories();
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro ao deletar');
  }
}

onMounted(loadCategories);
</script>
