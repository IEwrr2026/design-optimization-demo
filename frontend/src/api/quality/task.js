import request from '@/transport'

export function listTask(query) {
  return request({
    url: '/qms/task/list',
    method: 'get',
    params: query
  })
}

export function updateTask(data) {
  return request({
    url: '/qms/task',
    method: 'put',
    data: data
  })
}
