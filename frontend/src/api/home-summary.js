import request from '@/transport'

// 综合首页只需要各模块的概览数据，所有请求均交由本地流程处理。
export const getDossierHomeSummary = params => request.get('/project1/home/dossier-summary', { params })
export const getMonitorTree = params => request.get('/monitor/tree', { params })
export const listKqcMiningResults = params => request.get('/feedback/warning/kqc-mining/results', { params })
export const listWarningDetectResults = params => request.get('/feedback/warning/detect/results', { params })
export const listFaultIdentifyResults = params => request.get('/service/identify/results', { params })
export const listKeyProcessResults = params => request.get('/service/identify/key_process_results', { params })
