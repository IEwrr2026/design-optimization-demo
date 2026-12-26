import request from '@/transport'

export function listProblem(query) {
  return request({
    url: '/qms/problem/list',
    method: 'get',
    params: query
  })
}

export function getProblem(problemId) {
  return request({
    url: '/qms/problem/' + problemId,
    method: 'get'
  })
}

export function updateProblem(data) {
  return request({
    url: '/qms/problem',
    method: 'put',
    data: data
  })
}
