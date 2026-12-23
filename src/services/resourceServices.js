import { apiRequest } from './apiClient.js'

function createResourceService(resourcePath) {
  return {
    list() {
      return apiRequest(resourcePath)
    },

    getById(id) {
      return apiRequest(`${resourcePath}/${encodeURIComponent(id)}`)
    },

    create(data) {
      return apiRequest(resourcePath, { method: 'POST', body: data })
    },

    update(id, changes) {
      return apiRequest(`${resourcePath}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: changes,
      })
    },

    remove(id) {
      return apiRequest(`${resourcePath}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    },
  }
}

export const habitsService = createResourceService('/habits')
export const tasksService = createResourceService('/tasks')
export const focusSessionsService = createResourceService('/focus-sessions')
