import request from '@/transport'

export function addLog(data) {
  return request({
    url: '/qms/log',
    method: 'post',
    data: data
  })
}
