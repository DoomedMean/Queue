import { createRouter, createWebHistory } from 'vue-router'
import QueueDisplay from '../views/QueueDisplay.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'queue',
      component: QueueDisplay,
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('../views/AdminView.vue'),
    },
    {
      path: '/take',
      name: 'take',
      component: () => import('../views/TakeQueueView.vue'),
    },
  ],
})

export default router
